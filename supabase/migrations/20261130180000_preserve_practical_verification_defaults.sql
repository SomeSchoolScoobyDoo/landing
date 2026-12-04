begin;

drop policy if exists "Learners can submit required capstone work for enrolled published lessons"
  on public.course_practical_submissions;
create policy "Learners can submit required practical work for enrolled published lessons"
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
        and coalesce((l.content->'practical_exercise'->>'verification_required')::boolean,true)
    )
    and not exists (
      select 1 from public.course_practical_submissions prior
      where prior.user_id=auth.uid()
        and prior.lesson_id=course_practical_submissions.lesson_id
        and prior.status='approved'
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
  from public.lessons l join public.course_modules m on m.id=l.module_id
  where m.course_id=p_course_id and m.status='published' and l.status='published';
  if v_lesson_count=0 then
    return query select false,'This course has no published lessons to complete'::text,null::text; return;
  end if;

  if exists (
    select 1 from public.lessons l join public.course_modules m on m.id=l.module_id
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
    select 1 from public.lessons l join public.course_modules m on m.id=l.module_id
    where m.course_id=p_course_id and m.status='published' and l.status='published'
      and coalesce((l.content->'practical_exercise'->>'verification_required')::boolean,true)
      and not exists (
        select 1 from public.course_practical_submissions s
        where s.user_id=p_user_id and s.course_id=p_course_id
          and s.lesson_id=l.id and s.status='approved'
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

  select t.version into v_template from private.certificate_templates t
  where t.is_active=true order by t.created_at desc limit 1;
  if v_template is null then
    return query select false,'The approved certificate artwork and authentic signatory signature are not installed yet'::text,null::text; return;
  end if;

  return query select true,null::text,v_template;
end;
$$;

update public.lessons l
set content=jsonb_set(
  l.content,
  '{practical_exercise,verification_required}',
  case when m.module_number=8 and l.lesson_number='8.2' then 'true'::jsonb else 'false'::jsonb end,
  true
),updated_at=now()
from public.course_modules m
join public.courses c on c.id=m.course_id
where l.module_id=m.id
  and c.slug='workflow-and-business-process-automation'
  and l.content ? 'practical_exercise';

commit;