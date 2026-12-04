begin;

create table if not exists public.course_practical_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  submission_text text not null default '',
  storage_path text,
  artifact_filename text,
  status text not null default 'pending'
    check (status in ('pending','approved','revision_requested')),
  reviewer_feedback text not null default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint practical_submission_has_evidence
    check (char_length(btrim(submission_text)) > 0 or storage_path is not null),
  constraint practical_submission_text_length
    check (char_length(submission_text) <= 10000)
);

create index if not exists course_practical_submissions_user_course_idx
  on public.course_practical_submissions(user_id,course_id,submitted_at desc);
create index if not exists course_practical_submissions_course_status_idx
  on public.course_practical_submissions(course_id,status,submitted_at);
create unique index if not exists course_practical_submissions_one_pending_per_lesson
  on public.course_practical_submissions(user_id,lesson_id) where status='pending';

alter table public.course_practical_submissions enable row level security;

drop policy if exists "Learners and academy admins can view practical submissions"
  on public.course_practical_submissions;
create policy "Learners and academy admins can view practical submissions"
  on public.course_practical_submissions
  for select to authenticated
  using (user_id=auth.uid() or public.is_academy_admin());

drop policy if exists "Learners can submit practical work for enrolled published lessons"
  on public.course_practical_submissions;
create policy "Learners can submit practical work for enrolled published lessons"
  on public.course_practical_submissions
  for insert to authenticated
  with check (
    user_id=auth.uid()
    and status='pending'
    and reviewed_by is null
    and reviewed_at is null
    and (
      storage_path is null
      or storage_path like auth.uid()::text || '/' || course_id::text || '/' || lesson_id::text || '/%'
    )
    and exists (
      select 1
      from public.course_enrollments e
      join public.course_modules m on m.course_id=e.course_id
      join public.lessons l on l.module_id=m.id
      where e.user_id=auth.uid()
        and e.course_id=course_practical_submissions.course_id
        and e.status='active'
        and l.id=course_practical_submissions.lesson_id
        and m.status='published'
        and l.status='published'
        and coalesce(l.content,'{}'::jsonb) ? 'practical_exercise'
    )
    and not exists (
      select 1 from public.course_practical_submissions prior
      where prior.user_id=auth.uid()
        and prior.lesson_id=course_practical_submissions.lesson_id
        and prior.status='approved'
    )
  );

drop policy if exists "Academy admins can review practical submissions"
  on public.course_practical_submissions;
create policy "Academy admins can review practical submissions"
  on public.course_practical_submissions
  for update to authenticated
  using (public.is_academy_admin())
  with check (public.is_academy_admin());

grant select,insert on public.course_practical_submissions to authenticated;
grant update(status,reviewer_feedback,reviewed_by,reviewed_at,updated_at)
  on public.course_practical_submissions to authenticated;
grant all on public.course_practical_submissions to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'course-practical-submissions',
  'course-practical-submissions',
  false,
  20971520,
  array['application/json','application/pdf','image/png','image/jpeg','text/plain','application/zip']
)
on conflict(id) do update set
  public=false,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Learners upload their own practical evidence"
  on storage.objects;
create policy "Learners upload their own practical evidence"
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id='course-practical-submissions'
    and (storage.foldername(name))[1]=auth.uid()::text
  );

drop policy if exists "Learners and admins read practical evidence"
  on storage.objects;
create policy "Learners and admins read practical evidence"
  on storage.objects
  for select to authenticated
  using (
    bucket_id='course-practical-submissions'
    and (
      (storage.foldername(name))[1]=auth.uid()::text
      or public.is_academy_admin()
    )
  );

create or replace function private.certificate_eligibility_for_user(
  p_user_id uuid,
  p_course_id uuid
)
returns table(eligible boolean,reason text,template_version text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_course public.courses%rowtype;
  v_name text;
  v_lesson_count integer;
  v_template text;
begin
  if p_user_id is null or p_course_id is null then
    return query select false,'A learner and course are required'::text,null::text; return;
  end if;

  select c.* into v_course from public.courses c where c.id=p_course_id;
  if not found or v_course.status<>'published' then
    return query select false,'This course is not currently published'::text,null::text; return;
  end if;
  if not v_course.certificate_enabled then
    return query select false,'This course is not configured to offer a formal certificate'::text,null::text; return;
  end if;
  if not exists (
    select 1 from public.course_enrollments e
    where e.user_id=p_user_id and e.course_id=p_course_id and e.status='active'
  ) then
    return query select false,'An active course enrolment is required'::text,null::text; return;
  end if;

  select count(*) into v_lesson_count
  from public.lessons l
  join public.course_modules m on m.id=l.module_id
  where m.course_id=p_course_id and m.status='published' and l.status='published';
  if v_lesson_count=0 then
    return query select false,'This course has no published lessons to complete'::text,null::text; return;
  end if;

  if exists (
    select 1 from public.lessons l
    join public.course_modules m on m.id=l.module_id
    where m.course_id=p_course_id and m.status='published' and l.status='published'
      and not exists (
        select 1 from public.lesson_progress p
        where p.user_id=p_user_id and p.lesson_id=l.id and p.completed_at is not null
      )
  ) then
    return query select false,'Complete every published lesson before requesting a certificate'::text,null::text; return;
  end if;

  if exists (
    select 1 from public.assessments a
    where a.course_id=p_course_id and a.required_for_certificate
      and (
        a.status<>'published'
        or not exists (
          select 1 from public.assessment_attempts aa
          where aa.assessment_id=a.id and aa.user_id=p_user_id and aa.passed=true
        )
      )
  ) then
    return query select false,'Pass every assessment marked as required for this certificate'::text,null::text; return;
  end if;

  if v_course.certificate_requires_practical_verification and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id=l.module_id
    where m.course_id=p_course_id
      and m.status='published'
      and l.status='published'
      and coalesce(l.content,'{}'::jsonb) ? 'practical_exercise'
      and not exists (
        select 1 from public.course_practical_submissions s
        where s.user_id=p_user_id
          and s.course_id=p_course_id
          and s.lesson_id=l.id
          and s.status='approved'
      )
  ) then
    return query select false,'Submit every required practical exercise and receive approval before requesting a certificate'::text,null::text; return;
  end if;

  if v_course.certificate_requires_completion_review then
    return query select false,'Additional course-completion review is required, but no completion-review record exists yet'::text,null::text; return;
  end if;

  select p.full_name into v_name from public.profiles p where p.id=p_user_id;
  if v_name is null or char_length(trim(v_name))<2 then
    return query select false,'A verified learner profile name is required'::text,null::text; return;
  end if;

  select t.version into v_template
  from private.certificate_templates t
  where t.is_active=true
  order by t.created_at desc
  limit 1;
  if v_template is null then
    return query select false,'The approved certificate artwork and authentic signatory signature are not installed yet'::text,null::text; return;
  end if;

  return query select true,null::text,v_template;
end;
$$;

commit;