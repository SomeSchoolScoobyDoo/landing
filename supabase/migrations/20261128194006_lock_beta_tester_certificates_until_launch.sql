create table if not exists public.beta_tester_certificate_release (
  id boolean primary key default true check (id = true),
  public_launch_live boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.beta_tester_certificate_release (id, public_launch_live)
values (true, false)
on conflict (id) do nothing;

alter table public.beta_tester_certificate_release enable row level security;
revoke all on table public.beta_tester_certificate_release from public, anon, authenticated;

create or replace function public.set_beta_tester_certificate_eligible(p_tester_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  launch_live boolean;
begin
  if auth.uid() is null or not exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  ) then
    raise exception 'Owner access required.';
  end if;

  select public_launch_live into launch_live
  from public.beta_tester_certificate_release
  where id = true;

  if coalesce(launch_live, false) is not true then
    raise exception 'Public launch has not been marked live. Tester certificates remain locked.';
  end if;

  update public.beta_testers
  set certificate_status = 'eligible',
      updated_at = now()
  where id = p_tester_id
    and tester_status = 'active'
    and certificate_status = 'pending_launch';

  if not found then
    raise exception 'Tester is not active or is not awaiting launch eligibility.';
  end if;
end;
$$;

create or replace function public.issue_beta_tester_appreciation_certificate(p_tester_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  issued_number text;
  launch_live boolean;
begin
  if auth.uid() is null or not exists (
    select 1 from public.platform_admins where user_id = auth.uid()
  ) then
    raise exception 'Owner access required.';
  end if;

  select public_launch_live into launch_live
  from public.beta_tester_certificate_release
  where id = true;

  if coalesce(launch_live, false) is not true then
    raise exception 'Public launch has not been marked live. Tester certificates remain locked.';
  end if;

  update public.beta_testers
  set certificate_status = 'issued',
      certificate_number = 'KZA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20)),
      certificate_issued_at = now(),
      updated_at = now()
  where id = p_tester_id
    and tester_status = 'active'
    and certificate_status = 'eligible'
    and certificate_number is null
    and certificate_issued_at is null
  returning certificate_number into issued_number;

  if issued_number is null then
    raise exception 'This tester is not eligible or an appreciation certificate has already been issued.';
  end if;

  return issued_number;
end;
$$;

revoke all on function public.set_beta_tester_certificate_eligible(uuid) from public, anon;
revoke all on function public.issue_beta_tester_appreciation_certificate(uuid) from public, anon;
grant execute on function public.set_beta_tester_certificate_eligible(uuid) to authenticated;
grant execute on function public.issue_beta_tester_appreciation_certificate(uuid) to authenticated;