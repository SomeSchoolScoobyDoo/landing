-- Restore owner-scoped lesson-progress write policies with active-enrolment
-- enforcement. The SELECT policy and table grants are managed separately.
drop policy if exists "Learners can create their own lesson progress" on public.lesson_progress;
create policy "Learners can create their own lesson progress"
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
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);

drop policy if exists "Learners can update their own lesson progress" on public.lesson_progress;
create policy "Learners can update their own lesson progress"
on public.lesson_progress for update to authenticated
using (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.course_enrollments e on e.course_id = m.course_id
    where l.id = lesson_progress.lesson_id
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
      and e.user_id = (select auth.uid())
      and e.status = 'active'
  )
);
