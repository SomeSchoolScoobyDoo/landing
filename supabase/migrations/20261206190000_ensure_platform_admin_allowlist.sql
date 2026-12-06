-- Keep the Eagle Eye owner allowlist in the migration history so both
-- fresh local databases and already-provisioned environments converge safely.
-- This is intentionally separate from private.academy_admins, which remains
-- the authoritative academy-admin registry.

begin;

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null
);

alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from public, anon, authenticated;
grant all on public.platform_admins to service_role;

insert into public.platform_admins (user_id)
select user_id
from private.academy_admins
on conflict (user_id) do nothing;

commit;
