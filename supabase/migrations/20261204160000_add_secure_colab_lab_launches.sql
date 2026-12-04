create table if not exists public.course_lab_launches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  status text not null default 'issued' check (status in ('issued','verified','expired','rejected')),
  expires_at timestamptz not null,
  verified_at timestamptz,
  evidence jsonb not null default '{}'::jsonb check (jsonb_typeof(evidence)='object'),
  created_at timestamptz not null default now(),
  constraint course_lab_launch_expiry check (expires_at > created_at)
);

create index if not exists course_lab_launches_user_lesson_idx
  on public.course_lab_launches(user_id, lesson_id, created_at desc);
create index if not exists course_lab_launches_expiry_idx
  on public.course_lab_launches(expires_at) where status='issued';

alter table public.course_lab_launches enable row level security;
revoke all on public.course_lab_launches from anon, authenticated;
grant insert on public.course_lab_launches to authenticated;

drop policy if exists "Learners can create their own eligible Colab launches" on public.course_lab_launches;
create policy "Learners can create their own eligible Colab launches"
on public.course_lab_launches for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'issued'
  and verified_at is null
  and evidence = '{}'::jsonb
  and expires_at > now()
  and expires_at <= now() + interval '35 minutes'
  and exists (
    select 1
    from public.course_enrollments e
    join public.course_modules m on m.course_id = e.course_id
    join public.lessons l on l.module_id = m.id
    join public.courses c on c.id = m.course_id
    where e.user_id = (select auth.uid())
      and e.course_id = course_lab_launches.course_id
      and e.status = 'active'
      and c.status = 'published'
      and m.status = 'published'
      and l.status = 'published'
      and l.id = course_lab_launches.lesson_id
      and coalesce((l.content->'colab_lab'->>'enabled')::boolean, false) = true
  )
);
