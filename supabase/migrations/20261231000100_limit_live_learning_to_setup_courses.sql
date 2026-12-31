-- Keep the full curriculum visible as a public preview, but limit actual learning
-- access to the Setup Courses category until the academy is ready for wider release.

begin;

create or replace function private.is_setup_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.courses c
    join public.course_categories cc on cc.id = c.category_id
    where c.id = p_course_id
      and cc.name = 'Setup Courses'
  );
$$;

grant usage on schema private to authenticated, service_role;
revoke all on function private.is_setup_course(uuid) from public, anon;
grant execute on function private.is_setup_course(uuid) to authenticated, service_role;

-- Direct table inserts must not bypass the course enrolment workflow.
drop policy if exists "Learners can enrol themselves in published courses" on public.course_enrollments;
create policy "Learners can enrol themselves in published setup courses"
on public.course_enrollments for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.courses c
    where c.id = course_enrollments.course_id
      and c.status = 'published'
      and c.access_type = 'free'
      and private.is_setup_course(c.id)
  )
);

-- The public catalogue and preview RPC remain available. Direct public reads of
-- module rows are removed so preview access stays limited to the dedicated RPC.
drop policy if exists "Public can view modules in published courses" on public.course_modules;

drop policy if exists "Learners can view modules in published courses" on public.course_modules;
create policy "Learners can view modules in published setup courses"
on public.course_modules for select to authenticated
using (
  status = 'published'
  and private.is_setup_course(course_id)
  and exists (
    select 1
    from public.courses c
    join public.course_enrollments e on e.course_id = c.id
    where c.id = course_modules.course_id
      and c.status = 'published'
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can view lessons in published courses" on public.lessons;
create policy "Learners can view lessons in published setup courses"
on public.lessons for select to authenticated
using (
  status = 'published'
  and exists (
    select 1
    from public.course_modules m
    join public.courses c on c.id = m.course_id
    join public.course_enrollments e on e.course_id = c.id
    where m.id = lessons.module_id
      and m.status = 'published'
      and c.status = 'published'
      and private.is_setup_course(c.id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can view resources for published lessons" on public.lesson_resources;
create policy "Learners can view resources for published setup lessons"
on public.lesson_resources for select to authenticated
using (
  exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.course_enrollments e on e.course_id = c.id
    where l.id = lesson_resources.lesson_id
      and l.status = 'published'
      and m.status = 'published'
      and c.status = 'published'
      and private.is_setup_course(c.id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can read their own lesson progress" on public.lesson_progress;
create policy "Learners can read their own setup course progress"
on public.lesson_progress for select to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.course_enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and private.is_setup_course(c.id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can create their own lesson progress" on public.lesson_progress;
create policy "Learners can create their own setup course progress"
on public.lesson_progress for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.course_enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and l.status = 'published'
      and m.status = 'published'
      and c.status = 'published'
      and private.is_setup_course(c.id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can update their own lesson progress" on public.lesson_progress;
create policy "Learners can update their own setup course progress"
on public.lesson_progress for update to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.course_enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and private.is_setup_course(c.id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.course_enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and l.status = 'published'
      and m.status = 'published'
      and c.status = 'published'
      and private.is_setup_course(c.id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can view published course assessments" on public.assessments;
create policy "Learners can view published setup course assessments"
on public.assessments for select to authenticated
using (
  status = 'published'
  and private.is_setup_course(course_id)
  and exists (
    select 1
    from public.courses c
    join public.course_enrollments e on e.course_id = c.id
    where c.id = assessments.course_id
      and c.status = 'published'
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
  and (
    lesson_id is null
    or exists (
      select 1
      from public.lessons l
      join public.course_modules m on m.id = l.module_id
      where l.id = assessments.lesson_id
        and l.status = 'published'
        and m.status = 'published'
        and m.course_id = assessments.course_id
    )
  )
);

drop policy if exists "Learners can view questions for published assessments" on public.assessment_questions;
create policy "Learners can view questions for published setup assessments"
on public.assessment_questions for select to authenticated
using (
  exists (
    select 1
    from public.assessments a
    join public.course_enrollments e on e.course_id = a.course_id
    where a.id = assessment_questions.assessment_id
      and a.status = 'published'
      and private.is_setup_course(a.course_id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
      and exists (
        select 1 from public.courses c
        where c.id = a.course_id and c.status = 'published'
      )
      and (
        a.lesson_id is null
        or exists (
          select 1
          from public.lessons l
          join public.course_modules m on m.id = l.module_id
          where l.id = a.lesson_id
            and l.status = 'published'
            and m.status = 'published'
            and m.course_id = a.course_id
        )
      )
  )
);

drop policy if exists "Learners can read their own assessment attempts" on public.assessment_attempts;
create policy "Learners can read their own setup course assessment attempts"
on public.assessment_attempts for select to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.assessments a
    join public.course_enrollments e on e.course_id = a.course_id
    where a.id = assessment_attempts.assessment_id
      and private.is_setup_course(a.course_id)
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

-- Preserve the existing assessment engine but place it behind a wrapper that
-- refuses submissions for courses outside the Setup category.
alter function public.submit_assessment(uuid, jsonb) set schema private;
alter function private.submit_assessment(uuid, jsonb) rename to submit_assessment_unrestricted;

create function public.submit_assessment(
  p_assessment_id uuid,
  p_answers jsonb
)
returns table (
  attempt_id uuid,
  attempt_number integer,
  score_percentage numeric,
  passed boolean
)
language plpgsql
security definer
set search_path = 'pg_catalog', 'public', 'private'
as $$
declare
  v_course_id uuid;
begin
  select a.course_id
    into v_course_id
  from public.assessments a
  where a.id = p_assessment_id;

  if v_course_id is null or not private.is_setup_course(v_course_id) then
    raise exception 'This course is currently preview-only'
      using errcode = '42501';
  end if;

  return query
    select *
    from private.submit_assessment_unrestricted(p_assessment_id, p_answers);
end;
$$;

revoke all on function private.submit_assessment_unrestricted(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.submit_assessment(uuid, jsonb) from public, anon;
grant execute on function public.submit_assessment(uuid, jsonb) to authenticated, service_role;

-- Enforce the same restriction in the trusted enrolment RPC, not just in UI.
create or replace function public.manage_course_enrollment(
  p_course_slug text,
  p_action text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_id uuid;
begin
  if p_action = 'enrol' then
    select c.id
      into v_course_id
    from public.courses c
    where c.slug = p_course_slug
      and c.status = 'published'
      and private.is_setup_course(c.id);

    if v_course_id is null then
      raise exception 'This course is currently preview-only'
        using errcode = '42501';
    end if;
  end if;

  perform private.manage_course_enrollment(p_course_slug, p_action);
end;
$$;

revoke all on function private.manage_course_enrollment(text, text) from public, anon, authenticated;
revoke all on function public.manage_course_enrollment(text, text) from public, anon;
grant execute on function public.manage_course_enrollment(text, text) to authenticated, service_role;

-- Extend the same learner-only gate to practical work, lab launches, activity
-- progress and course feedback. Restrictive policies combine with existing
-- policies using AND, preserving the current submission validation rules.

create policy "Only Setup courses allow practical submissions"
on public.course_practical_submissions
as restrictive for insert to authenticated
with check (private.is_setup_course(course_id));

create policy "Only Setup courses allow Colab lab launches"
on public.course_lab_launches
as restrictive for insert to authenticated
with check (private.is_setup_course(course_id));

create policy "Only Setup courses allow lesson activity progress"
on public.lesson_activity_progress
as restrictive for all to authenticated
using (
  exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    where l.id = lesson_activity_progress.lesson_id
      and private.is_setup_course(m.course_id)
  )
)
with check (
  exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    where l.id = lesson_activity_progress.lesson_id
      and private.is_setup_course(m.course_id)
  )
);

create policy "Only Setup courses allow course feedback"
on public.course_feedback
as restrictive for insert to authenticated
with check (private.is_setup_course(course_id));

commit;
