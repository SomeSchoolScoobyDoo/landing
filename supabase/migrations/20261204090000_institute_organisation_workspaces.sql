-- Kaizora multi-tenant institute and organisation workspaces.
-- Additive only: learner/course tables and the public marketing shell are untouched.
create extension if not exists pgcrypto with schema extensions;

alter table public.organizations
  add column if not exists plan_tier text not null default 'free',
  add column if not exists billing_status text not null default 'free';

alter table public.organizations
  drop constraint if exists organizations_plan_tier_check;
alter table public.organizations
  add constraint organizations_plan_tier_check
  check (plan_tier in ('free', 'basic', 'premium', 'custom'));

alter table public.organizations
  drop constraint if exists organizations_billing_status_check;
alter table public.organizations
  add constraint organizations_billing_status_check
  check (billing_status in ('free', 'trial', 'active', 'past_due', 'cancelled'));

create table if not exists public.organization_units (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  unit_type text not null check (unit_type in ('class', 'team')),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  description text not null default '' check (char_length(description) <= 500),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, unit_type, name),
  unique (organization_id, id)
);

create index if not exists organization_units_org_type_status_idx
  on public.organization_units (organization_id, unit_type, status, created_at);

create table if not exists public.organization_unit_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  unit_id uuid references public.organization_units(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  membership_role text not null check (
    membership_role in ('class_admin', 'team_lead', 'lecturer', 'student', 'employee')
  ),
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (unit_id, user_id),
  constraint organization_unit_membership_org_match
    foreign key (organization_id, unit_id)
    references public.organization_units(organization_id, id)
    on delete cascade
);

create index if not exists organization_unit_memberships_user_idx
  on public.organization_unit_memberships (user_id, organization_id, unit_id);
create index if not exists organization_unit_memberships_unit_role_idx
  on public.organization_unit_memberships (unit_id, membership_role);

create table if not exists public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  unit_id uuid not null references public.organization_units(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invite_role text not null check (
    invite_role in ('school_admin', 'corporate_admin', 'class_admin', 'team_lead', 'lecturer', 'student', 'employee')
  ),
  invited_email text check (invited_email is null or (char_length(invited_email) between 5 and 254)),
  max_uses integer not null default 1 check (max_uses between 1 and 500),
  use_count integer not null default 0 check (use_count >= 0),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint organization_invite_expiry_check check (expires_at > created_at),
  constraint organization_invite_uses_check check (use_count <= max_uses),
  constraint organization_invite_org_unit_match
    foreign key (organization_id, unit_id)
    references public.organization_units(organization_id, id)
    on delete cascade
);

create index if not exists organization_invites_org_created_idx
  on public.organization_invites (organization_id, created_at desc);
create index if not exists organization_invites_unit_status_idx
  on public.organization_invites (unit_id, expires_at, revoked_at);

create or replace function public.set_organization_unit_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists organization_units_set_updated_at on public.organization_units;
create trigger organization_units_set_updated_at
before update on public.organization_units
for each row execute function public.set_organization_unit_updated_at();

create or replace function public.can_manage_organization(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_memberships m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = target_organization_id
      and m.user_id = (select auth.uid())
      and m.membership_role in ('school_admin', 'corporate_admin')
      and o.status in ('pending', 'active')
  );
$$;

create or replace function public.can_manage_organization_unit(target_unit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_units u
    join public.organizations o on o.id = u.organization_id
    where u.id = target_unit_id
      and u.status = 'active'
      and o.status in ('pending', 'active')
      and (
        public.can_manage_organization(u.organization_id)
        or exists (
          select 1
          from public.organization_unit_memberships um
          where um.unit_id = u.id
            and um.user_id = (select auth.uid())
            and um.membership_role in ('class_admin', 'team_lead')
        )
      )
  );
$$;

create or replace function public.get_my_organization_workspaces()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_result jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'name', o.name,
    'organization_type', o.organization_type,
    'status', o.status,
    'verification_status', o.verification_status,
    'plan_tier', o.plan_tier,
    'billing_status', o.billing_status,
    'membership_role', m.membership_role,
    'created_at', o.created_at
  ) order by o.created_at desc), '[]'::jsonb)
  into v_result
  from public.organization_memberships m
  join public.organizations o on o.id = m.organization_id
  where m.user_id = v_user_id;

  return v_result;
end;
$$;

create or replace function public.create_organization_unit(
  p_organization_id uuid,
  p_name text,
  p_description text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org public.organizations%rowtype;
  v_unit_type text;
  v_limit integer;
  v_count integer;
  v_unit public.organization_units%rowtype;
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 100 then
    raise exception 'Name must be between 2 and 100 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(p_description, '')) > 500 then
    raise exception 'Description is too long' using errcode = '22023';
  end if;

  select * into v_org
  from public.organizations
  where id = p_organization_id
    and status in ('pending', 'active');
  if not found or not public.can_manage_organization(p_organization_id) then
    raise exception 'You cannot manage this workspace' using errcode = '42501';
  end if;

  v_unit_type := case when v_org.organization_type = 'school' then 'class' else 'team' end;
  v_limit := case v_org.plan_tier when 'free' then 1 when 'basic' then 5 when 'premium' then 25 else 1000 end;
  select count(*) into v_count from public.organization_units
  where organization_id = p_organization_id and status = 'active';
  if v_count >= v_limit then
    raise exception 'Your % plan allows up to % active % units. Upgrade to add more.', v_org.plan_tier, v_limit, case when v_unit_type = 'class' then 'classes' else 'teams' end using errcode = 'P0001';
  end if;

  insert into public.organization_units (organization_id, unit_type, name, description, created_by)
  values (p_organization_id, v_unit_type, btrim(p_name), coalesce(btrim(p_description), ''), v_user_id)
  returning * into v_unit;

  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id, metadata)
  values (v_user_id, p_organization_id, 'organization.unit.created', v_unit_type, v_unit.id::text,
    jsonb_build_object('name', v_unit.name));

  return jsonb_build_object('id', v_unit.id, 'unit_type', v_unit.unit_type, 'name', v_unit.name);
end;
$$;

create or replace function public.create_organization_invite(
  p_organization_id uuid,
  p_unit_id uuid,
  p_token_hash text,
  p_invite_role text,
  p_invited_email text default null,
  p_max_uses integer default 1,
  p_expires_at timestamptz default (now() + interval '7 days')
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org public.organizations%rowtype;
  v_unit public.organization_units%rowtype;
  v_user_id uuid := (select auth.uid());
  v_org_admin boolean;
  v_invite public.organization_invites%rowtype;
  v_member_limit integer;
  v_member_count integer;
  v_admin_limit integer;
  v_admin_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation token' using errcode = '22023';
  end if;
  if p_max_uses is null or p_max_uses not between 1 and 500 then
    raise exception 'Invitation use limit must be between 1 and 500' using errcode = '22023';
  end if;
  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '30 days' then
    raise exception 'Invitation expiry must be within the next 30 days' using errcode = '22023';
  end if;
  if p_invited_email is not null and (char_length(p_invited_email) > 254 or p_invited_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;

  select * into v_org from public.organizations
  where id = p_organization_id and status in ('pending', 'active');
  if v_org.id is null then raise exception 'Workspace was not found' using errcode = 'P0002'; end if;
  v_org_admin := public.can_manage_organization(p_organization_id);
  if p_invite_role in ('school_admin', 'corporate_admin') then
    if not v_org_admin or p_unit_id is not null then
      raise exception 'Only a general administrator can invite another general administrator' using errcode = '42501';
    end if;
    if (v_org.organization_type = 'school' and p_invite_role <> 'school_admin')
      or (v_org.organization_type = 'corporation' and p_invite_role <> 'corporate_admin') then
      raise exception 'Choose the administrator role for this workspace type' using errcode = '22023';
    end if;
  else
    select * into v_unit from public.organization_units
    where id = p_unit_id and organization_id = p_organization_id and status = 'active';
    if p_unit_id is null or v_unit.id is null then
      raise exception 'Choose a valid class or team' using errcode = 'P0002';
    end if;
    if not v_org_admin and not public.can_manage_organization_unit(p_unit_id) then
      raise exception 'You cannot create invitations for this unit' using errcode = '42501';
    end if;
    if v_org.organization_type = 'school' then
      if v_unit.unit_type <> 'class' or p_invite_role not in ('student', 'lecturer', 'class_admin') then
        raise exception 'Choose a valid role for this institute class' using errcode = '22023';
      end if;
    else
      if v_unit.unit_type <> 'team' or p_invite_role not in ('employee', 'team_lead') then
        raise exception 'Choose a valid role for this organisation team' using errcode = '22023';
      end if;
    end if;
  end if;

  if p_invite_role in ('class_admin', 'team_lead', 'school_admin', 'corporate_admin') and not v_org_admin then
    raise exception 'Only a general administrator can appoint another unit administrator' using errcode = '42501';
  end if;

  if p_invite_role in ('class_admin', 'team_lead', 'school_admin', 'corporate_admin') then
    v_admin_limit := case v_org.plan_tier when 'free' then 2 when 'basic' then 5 when 'premium' then 20 else 1000 end;
    select
      (select count(*) from public.organization_memberships
        where organization_id = p_organization_id and membership_role in ('school_admin', 'corporate_admin'))
      + (select count(*) from public.organization_unit_memberships
        where organization_id = p_organization_id and membership_role in ('class_admin', 'team_lead'))
      + (select count(*) from public.organization_invites
        where organization_id = p_organization_id
          and invite_role in ('class_admin', 'team_lead', 'school_admin', 'corporate_admin')
          and revoked_at is null and expires_at > now() and use_count < max_uses)
    into v_admin_count;
    if v_admin_count >= v_admin_limit then
      raise exception 'Your % plan allows up to % administrator seats', v_org.plan_tier, v_admin_limit using errcode = 'P0001';
    end if;
  end if;

  v_member_limit := case v_org.plan_tier when 'free' then 25 when 'basic' then 100 when 'premium' then 500 else 10000 end;
  select count(*) into v_member_count from public.organization_memberships
  where organization_id = p_organization_id;
  if v_member_count >= v_member_limit then
    raise exception 'Your % plan allows up to % members. Upgrade to add more.', v_org.plan_tier, v_member_limit using errcode = 'P0001';
  end if;

  insert into public.organization_invites (
    organization_id, unit_id, token_hash, invite_role, invited_email, max_uses, expires_at, created_by
  ) values (
    p_organization_id, p_unit_id, p_token_hash, p_invite_role,
    case when p_invited_email is null then null else lower(btrim(p_invited_email)) end,
    p_max_uses, p_expires_at, v_user_id
  ) returning * into v_invite;

  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id, metadata)
  values (v_user_id, p_organization_id, 'organization.invite.created', 'organization_invite', v_invite.id::text,
    jsonb_build_object('unit_id', p_unit_id, 'role', p_invite_role, 'max_uses', p_max_uses, 'expires_at', p_expires_at));

  return jsonb_build_object('id', v_invite.id, 'expires_at', v_invite.expires_at, 'max_uses', v_invite.max_uses);
end;
$$;

create or replace function public.preview_organization_invite(p_token_hash text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_invite public.organization_invites%rowtype;
  v_org public.organizations%rowtype;
  v_unit public.organization_units%rowtype;
  v_status text;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into v_invite from public.organization_invites where token_hash = p_token_hash;
  if not found then return null; end if;
  select * into v_org from public.organizations where id = v_invite.organization_id;
  if v_invite.unit_id is not null then
    select * into v_unit from public.organization_units where id = v_invite.unit_id;
  end if;

  v_status := case
    when v_invite.revoked_at is not null then 'revoked'
    when v_invite.expires_at <= now() then 'expired'
    when v_invite.use_count >= v_invite.max_uses then 'full'
    when v_org.status <> 'active' or v_org.verification_status <> 'verified' then 'awaiting_verification'
    else 'ready'
  end;

  return jsonb_build_object(
    'organization_id', v_org.id,
    'organization_name', v_org.name,
    'organization_type', v_org.organization_type,
    'unit_id', v_unit.id,
    'unit_name', v_unit.name,
    'unit_type', v_unit.unit_type,
    'invite_role', v_invite.invite_role,
    'invited_email', v_invite.invited_email,
    'expires_at', v_invite.expires_at,
    'status', v_status
  );
end;
$$;

create or replace function public.accept_organization_invite(p_token_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text := lower(coalesce((select auth.jwt() ->> 'email'), ''));
  v_invite public.organization_invites%rowtype;
  v_org public.organizations%rowtype;
  v_unit public.organization_units%rowtype;
  v_member_limit integer;
  v_member_count integer;
  v_org_role text;
begin
  if v_user_id is null then
    raise exception 'Sign in to join this workspace' using errcode = '28000';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation link' using errcode = '22023';
  end if;

  select * into v_invite
  from public.organization_invites
  where token_hash = p_token_hash
  for update;
  if not found then raise exception 'This invitation link is not valid' using errcode = 'P0002'; end if;
  if v_invite.revoked_at is not null then raise exception 'This invitation has been revoked' using errcode = 'P0001'; end if;
  if v_invite.expires_at <= now() then raise exception 'This invitation has expired' using errcode = 'P0001'; end if;
  if v_invite.use_count >= v_invite.max_uses then raise exception 'This invitation has reached its use limit' using errcode = 'P0001'; end if;

  select * into v_org from public.organizations where id = v_invite.organization_id;
  select * into v_unit from public.organization_units where id = v_invite.unit_id;
  if v_org.status <> 'active' or v_org.verification_status <> 'verified' then
    raise exception 'This workspace must complete verification before invitations can be accepted' using errcode = 'P0001';
  end if;
  if v_invite.invited_email is not null and lower(v_invite.invited_email) <> v_email then
    raise exception 'This invitation was issued to a different email address' using errcode = '42501';
  end if;

  v_member_limit := case v_org.plan_tier when 'free' then 25 when 'basic' then 100 when 'premium' then 500 else 10000 end;
  select count(*) into v_member_count from public.organization_memberships
  where organization_id = v_org.id;
  if not exists (
    select 1 from public.organization_memberships
    where organization_id = v_org.id and user_id = v_user_id
  ) and v_member_count >= v_member_limit then
    raise exception 'This workspace has reached its member limit' using errcode = 'P0001';
  end if;

  v_org_role := case
    when v_invite.invite_role in ('school_admin', 'corporate_admin') then v_invite.invite_role
    when v_org.organization_type = 'school' and v_invite.invite_role = 'lecturer' then 'lecturer'
    when v_org.organization_type = 'school' then 'student'
    else 'employee'
  end;

  insert into public.organization_memberships (organization_id, user_id, membership_role, invited_by)
  values (v_org.id, v_user_id, v_org_role, v_invite.created_by)
  on conflict (organization_id, user_id) do update
  set membership_role = excluded.membership_role
  where excluded.membership_role in ('school_admin', 'corporate_admin');

  if v_invite.unit_id is not null then
    insert into public.organization_unit_memberships (
      organization_id, unit_id, user_id, membership_role, added_by
    ) values (
      v_org.id, v_unit.id, v_user_id, v_invite.invite_role, v_invite.created_by
    )
    on conflict (unit_id, user_id) do update
    set membership_role = excluded.membership_role
    where public.organization_unit_memberships.membership_role not in ('class_admin', 'team_lead');
  end if;

  update public.organization_invites
  set use_count = use_count + 1
  where id = v_invite.id;

  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id, metadata)
  values (v_user_id, v_org.id, 'organization.invite.accepted',
    case when v_invite.unit_id is null then 'organization' else 'organization_unit' end,
    coalesce(v_unit.id::text, v_org.id::text),
    jsonb_build_object('role', v_invite.invite_role));

  return jsonb_build_object(
    'organization_id', v_org.id,
    'organization_name', v_org.name,
    'unit_id', v_unit.id,
    'unit_name', v_unit.name,
    'membership_role', v_invite.invite_role
  );
end;
$$;

create or replace function public.get_organization_workspace(p_organization_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_org public.organizations%rowtype;
  v_user_id uuid := (select auth.uid());
  v_is_admin boolean;
  v_units jsonb;
  v_member_count integer;
  v_active_enrolments integer;
  v_completed_lessons integer;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into v_org from public.organizations where id = p_organization_id;
  if not found or v_org.status not in ('pending', 'active') then
    raise exception 'Workspace not found' using errcode = 'P0002';
  end if;

  v_is_admin := public.can_manage_organization(p_organization_id);
  if not v_is_admin and not exists (
    select 1 from public.organization_unit_memberships um
    join public.organization_units u on u.id = um.unit_id
    where u.organization_id = p_organization_id
      and um.user_id = v_user_id
      and um.membership_role in ('class_admin', 'team_lead')
  ) then
    raise exception 'You do not have permission to view this workspace' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', u.id,
    'name', u.name,
    'unit_type', u.unit_type,
    'description', u.description,
    'status', u.status,
    'member_count', (select count(*) from public.organization_unit_memberships um where um.unit_id = u.id),
    'active_learners', (select count(distinct ce.user_id)
      from public.organization_unit_memberships um
      join public.course_enrollments ce on ce.user_id = um.user_id and ce.status = 'active'
      where um.unit_id = u.id),
    'completed_lessons', (select count(*)
      from public.organization_unit_memberships um
      join public.lesson_progress lp on lp.user_id = um.user_id and lp.completed_at is not null
      where um.unit_id = u.id)
  ) order by u.created_at), '[]'::jsonb)
  into v_units
  from public.organization_units u
  where u.organization_id = p_organization_id
    and u.status = 'active'
    and (
      v_is_admin
      or exists (
        select 1 from public.organization_unit_memberships um
        where um.unit_id = u.id and um.user_id = v_user_id
          and um.membership_role in ('class_admin', 'team_lead')
      )
    );

  select count(*) into v_member_count
  from public.organization_memberships m
  where m.organization_id = p_organization_id;
  select count(*) into v_active_enrolments
  from public.course_enrollments ce
  join public.organization_memberships m on m.user_id = ce.user_id
  where m.organization_id = p_organization_id and ce.status = 'active';
  select count(*) into v_completed_lessons
  from public.lesson_progress lp
  join public.organization_memberships m on m.user_id = lp.user_id
  where m.organization_id = p_organization_id and lp.completed_at is not null;

  return jsonb_build_object(
    'organization', jsonb_build_object(
      'id', v_org.id, 'name', v_org.name, 'organization_type', v_org.organization_type,
      'status', v_org.status, 'verification_status', v_org.verification_status,
      'plan_tier', v_org.plan_tier, 'billing_status', v_org.billing_status
    ),
    'is_org_admin', v_is_admin,
    'member_count', case when v_is_admin then v_member_count else null end,
    'active_enrolments', case when v_is_admin then v_active_enrolments else null end,
    'completed_lessons', case when v_is_admin then v_completed_lessons else null end,
    'units', v_units
  );
end;
$$;

create or replace function public.get_organization_unit_roster(p_unit_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_unit public.organization_units%rowtype;
  v_org public.organizations%rowtype;
  v_user_id uuid := (select auth.uid());
  v_members jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into v_unit from public.organization_units where id = p_unit_id and status = 'active';
  if not found then raise exception 'Unit not found' using errcode = 'P0002'; end if;
  select * into v_org from public.organizations where id = v_unit.organization_id;
  if not public.can_manage_organization(v_org.id) and not public.can_manage_organization_unit(v_unit.id) then
    raise exception 'You do not have permission to view this roster' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id', um.user_id,
    'name', coalesce(nullif(p.full_name, ''), u.email),
    'email', u.email,
    'membership_role', um.membership_role,
    'active_courses', (select count(*) from public.course_enrollments ce where ce.user_id = um.user_id and ce.status = 'active'),
    'completed_lessons', (select count(*) from public.lesson_progress lp where lp.user_id = um.user_id and lp.completed_at is not null),
    'last_active', (select max(lp.updated_at) from public.lesson_progress lp where lp.user_id = um.user_id)
  ) order by coalesce(nullif(p.full_name, ''), u.email)), '[]'::jsonb)
  into v_members
  from public.organization_unit_memberships um
  join auth.users u on u.id = um.user_id
  left join public.profiles p on p.id = um.user_id
  where um.unit_id = v_unit.id;

  return jsonb_build_object(
    'organization', jsonb_build_object('id', v_org.id, 'name', v_org.name, 'organization_type', v_org.organization_type),
    'unit', jsonb_build_object('id', v_unit.id, 'name', v_unit.name, 'unit_type', v_unit.unit_type, 'description', v_unit.description),
    'members', v_members
  );
end;
$$;

create or replace function public.list_organization_invites(p_organization_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_invites jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not public.can_manage_organization(p_organization_id) and not exists (
    select 1 from public.organization_unit_memberships um
    join public.organization_units u on u.id = um.unit_id
    where u.organization_id = p_organization_id and um.user_id = v_user_id
      and um.membership_role in ('class_admin', 'team_lead')
  ) then
    raise exception 'You cannot view invitations for this workspace' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'unit_id', i.unit_id, 'unit_name', u.name,
    'invite_role', i.invite_role, 'invited_email', i.invited_email,
    'max_uses', i.max_uses, 'use_count', i.use_count,
    'expires_at', i.expires_at, 'revoked_at', i.revoked_at, 'created_at', i.created_at
  ) order by i.created_at desc), '[]'::jsonb)
  into v_invites
  from public.organization_invites i
  left join public.organization_units u on u.id = i.unit_id
  where i.organization_id = p_organization_id
    and (public.can_manage_organization(p_organization_id) or public.can_manage_organization_unit(i.unit_id));

  return v_invites;
end;
$$;

create or replace function public.revoke_organization_invite(p_invite_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.organization_invites%rowtype;
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into v_invite from public.organization_invites where id = p_invite_id;
  if not found then return false; end if;
  if not public.can_manage_organization(v_invite.organization_id)
    and (v_invite.unit_id is null or not public.can_manage_organization_unit(v_invite.unit_id)) then
    raise exception 'You cannot revoke this invitation' using errcode = '42501';
  end if;
  update public.organization_invites set revoked_at = now()
  where id = p_invite_id and revoked_at is null;
  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id)
  values (v_user_id, v_invite.organization_id, 'organization.invite.revoked', 'organization_invite', p_invite_id::text);
  return true;
end;
$$;

alter table public.organization_units enable row level security;
alter table public.organization_unit_memberships enable row level security;
alter table public.organization_invites enable row level security;
revoke all on public.organization_units from anon, authenticated;
revoke all on public.organization_unit_memberships from anon, authenticated;
revoke all on public.organization_invites from anon, authenticated;
grant all on public.organization_units to service_role;
grant all on public.organization_unit_memberships to service_role;
grant all on public.organization_invites to service_role;

revoke all on function public.can_manage_organization(uuid) from public, anon;
revoke all on function public.can_manage_organization_unit(uuid) from public, anon;
revoke all on function public.get_my_organization_workspaces() from public, anon;
revoke all on function public.create_organization_unit(uuid, text, text) from public, anon;
revoke all on function public.create_organization_invite(uuid, uuid, text, text, text, integer, timestamptz) from public, anon;
revoke all on function public.preview_organization_invite(text) from public, anon;
revoke all on function public.accept_organization_invite(text) from public, anon;
revoke all on function public.get_organization_workspace(uuid) from public, anon;
revoke all on function public.get_organization_unit_roster(uuid) from public, anon;
revoke all on function public.list_organization_invites(uuid) from public, anon;
revoke all on function public.revoke_organization_invite(uuid) from public, anon;

grant execute on function public.can_manage_organization(uuid) to authenticated;
grant execute on function public.can_manage_organization_unit(uuid) to authenticated;
grant execute on function public.get_my_organization_workspaces() to authenticated;
grant execute on function public.create_organization_unit(uuid, text, text) to authenticated;
grant execute on function public.create_organization_invite(uuid, uuid, text, text, text, integer, timestamptz) to authenticated;
grant execute on function public.preview_organization_invite(text) to anon, authenticated;
grant execute on function public.accept_organization_invite(text) to authenticated;
grant execute on function public.get_organization_workspace(uuid) to authenticated;
grant execute on function public.get_organization_unit_roster(uuid) to authenticated;
grant execute on function public.list_organization_invites(uuid) to authenticated;
grant execute on function public.revoke_organization_invite(uuid) to authenticated;
