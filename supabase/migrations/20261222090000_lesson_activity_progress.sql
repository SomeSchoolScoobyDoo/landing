create table if not exists public.lesson_activity_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  activity_key text not null check (activity_key ~ '^[a-z0-9-]{1,80}$'),
  completed_at timestamptz not null default now(),
  unique (user_id, lesson_id, activity_key)
);

alter table public.lesson_activity_progress enable row level security;
revoke all on public.lesson_activity_progress from anon, authenticated;
grant select, insert, update on public.lesson_activity_progress to authenticated;

drop policy if exists "Learners manage their own activity progress" on public.lesson_activity_progress;
create policy "Learners manage their own activity progress"
on public.lesson_activity_progress for all to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.course_enrollments e on e.course_id = m.course_id
    where l.id = lesson_activity_progress.lesson_id
      and l.status = 'published' and m.status = 'published'
      and e.user_id = (select auth.uid()) and e.status = 'active'
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.course_enrollments e on e.course_id = m.course_id
    where l.id = lesson_activity_progress.lesson_id
      and l.status = 'published' and m.status = 'published'
      and e.user_id = (select auth.uid()) and e.status = 'active'
  )
);
