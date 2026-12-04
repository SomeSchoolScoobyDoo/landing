-- Reactivate withdrawn learner enrolments when a group assigns its pathway.
-- The course_enrollments table has a unique (user_id, course_id) constraint.
create or replace function public.enrol_new_unit_member_in_assigned_courses()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.course_enrollments (user_id, course_id, status)
  select new.user_id, uc.course_id, 'active'
  from public.organization_unit_courses uc
  join public.courses c on c.id = uc.course_id
  where uc.unit_id = new.unit_id
    and uc.status = 'active'
    and c.status = 'published'
    and c.access_type = 'free'
  on conflict (user_id, course_id) do update
  set status = 'active', withdrawn_at = null, enrolled_at = now(), updated_at = now()
  where public.course_enrollments.status = 'withdrawn';
  return new;
end;
$$;

create or replace function public.assign_course_to_unit(
  p_unit_id uuid,
  p_course_id uuid,
  p_due_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_unit public.organization_units%rowtype;
  v_org public.organizations%rowtype;
  v_course public.courses%rowtype;
  v_user_id uuid := (select auth.uid());
  v_limit integer;
  v_count integer;
  v_assignment public.organization_unit_courses%rowtype;
  v_enrolled integer;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into v_unit from public.organization_units where id = p_unit_id and status = 'active';
  if not found then raise exception 'Class or team not found' using errcode = 'P0002'; end if;
  select * into v_org from public.organizations where id = v_unit.organization_id and status in ('pending', 'active');
  if not found or not public.can_manage_organization_unit(p_unit_id) then
    raise exception 'You cannot assign learning to this group' using errcode = '42501';
  end if;
  select * into v_course from public.courses where id = p_course_id and status = 'published';
  if not found then raise exception 'Choose a published course' using errcode = 'P0002'; end if;
  if v_course.access_type <> 'free' then
    raise exception 'This course requires individual payment and cannot be automatically assigned' using errcode = '22023';
  end if;
  if p_due_at is not null and p_due_at < now() then
    raise exception 'The due date must be in the future' using errcode = '22023';
  end if;

  v_limit := case v_org.plan_tier when 'free' then 3 when 'basic' then 15 when 'premium' then 1000 else 1000 end;
  select count(*) into v_count from public.organization_unit_courses
  where unit_id = p_unit_id and status = 'active';
  if v_count >= v_limit and not exists (
    select 1 from public.organization_unit_courses
    where unit_id = p_unit_id and course_id = p_course_id and status = 'active'
  ) then
    raise exception 'Your % plan allows up to % assigned courses per group', v_org.plan_tier, v_limit using errcode = 'P0001';
  end if;

  insert into public.organization_unit_courses (organization_id, unit_id, course_id, assigned_by, due_at, status)
  values (v_org.id, p_unit_id, p_course_id, v_user_id, p_due_at, 'active')
  on conflict (unit_id, course_id) do update
  set status = 'active', due_at = excluded.due_at, assigned_by = excluded.assigned_by
  returning * into v_assignment;

  insert into public.course_enrollments (user_id, course_id, status)
  select um.user_id, p_course_id, 'active'
  from public.organization_unit_memberships um
  where um.unit_id = p_unit_id
  on conflict (user_id, course_id) do update
  set status = 'active', withdrawn_at = null, enrolled_at = now(), updated_at = now()
  where public.course_enrollments.status = 'withdrawn';

  get diagnostics v_enrolled = row_count;

  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id, metadata)
  values (v_user_id, v_org.id, 'organization.course.assigned', 'course', p_course_id::text,
    jsonb_build_object('unit_id', p_unit_id, 'due_at', p_due_at, 'new_or_reactivated_enrolments', v_enrolled));

  return jsonb_build_object(
    'id', v_assignment.id, 'course_id', v_course.id, 'title', v_course.title,
    'slug', v_course.slug, 'new_or_reactivated_enrolments', v_enrolled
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
  v_already_member boolean := false;
begin
  if v_user_id is null then raise exception 'Sign in to join this workspace' using errcode = '28000'; end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid invitation link' using errcode = '22023'; end if;

  select * into v_invite from public.organization_invites where token_hash = p_token_hash for update;
  if not found then raise exception 'This invitation link is not valid' using errcode = 'P0002'; end if;
  if v_invite.revoked_at is not null then raise exception 'This invitation has been revoked' using errcode = 'P0001'; end if;
  if v_invite.expires_at <= now() then raise exception 'This invitation has expired' using errcode = 'P0001'; end if;
  if v_invite.use_count >= v_invite.max_uses then raise exception 'This invitation has reached its use limit' using errcode = 'P0001'; end if;

  select * into v_org from public.organizations where id = v_invite.organization_id;
  if v_invite.unit_id is not null then
    select * into v_unit from public.organization_units where id = v_invite.unit_id;
  end if;
  if v_org.status <> 'active' or v_org.verification_status <> 'verified' then
    raise exception 'This workspace must complete verification before invitations can be accepted' using errcode = 'P0001';
  end if;
  if v_invite.invited_email is not null and lower(v_invite.invited_email) <> v_email then
    raise exception 'This invitation was issued to a different email address' using errcode = '42501';
  end if;

  if v_invite.unit_id is not null and v_invite.invite_role not in ('class_admin', 'team_lead')
    and exists (select 1 from public.organization_unit_memberships where unit_id = v_invite.unit_id and user_id = v_user_id) then
    return jsonb_build_object('organization_id', v_org.id, 'organization_name', v_org.name,
      'unit_id', v_unit.id, 'unit_name', v_unit.name, 'membership_role', v_invite.invite_role,
      'already_member', true);
  end if;
  if v_invite.unit_id is null and exists (
    select 1 from public.organization_memberships
    where organization_id = v_org.id and user_id = v_user_id
      and membership_role in ('school_admin', 'corporate_admin')
  ) then
    return jsonb_build_object('organization_id', v_org.id, 'organization_name', v_org.name,
      'unit_id', null, 'unit_name', null, 'membership_role', v_invite.invite_role,
      'already_member', true);
  end if;

  v_member_limit := case v_org.plan_tier when 'free' then 25 when 'basic' then 100 when 'premium' then 500 else 10000 end;
  select count(*) into v_member_count from public.organization_memberships where organization_id = v_org.id;
  if not exists (select 1 from public.organization_memberships where organization_id = v_org.id and user_id = v_user_id)
    and v_member_count >= v_member_limit then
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
    insert into public.organization_unit_memberships (organization_id, unit_id, user_id, membership_role, added_by)
    values (v_org.id, v_unit.id, v_user_id, v_invite.invite_role, v_invite.created_by)
    on conflict (unit_id, user_id) do update
    set membership_role = excluded.membership_role
    where public.organization_unit_memberships.membership_role not in ('class_admin', 'team_lead');

    insert into public.course_enrollments (user_id, course_id, status)
    select v_user_id, uc.course_id, 'active'
    from public.organization_unit_courses uc
    join public.courses c on c.id = uc.course_id
    where uc.unit_id = v_invite.unit_id and uc.status = 'active'
      and c.status = 'published' and c.access_type = 'free'
    on conflict (user_id, course_id) do update
    set status = 'active', withdrawn_at = null, enrolled_at = now(), updated_at = now()
    where public.course_enrollments.status = 'withdrawn';
  end if;

  update public.organization_invites set use_count = use_count + 1 where id = v_invite.id;
  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id, metadata)
  values (v_user_id, v_org.id, 'organization.invite.accepted',
    case when v_invite.unit_id is null then 'organization' else 'organization_unit' end,
    coalesce(v_unit.id::text, v_org.id::text),
    jsonb_build_object('role', v_invite.invite_role));

  return jsonb_build_object('organization_id', v_org.id, 'organization_name', v_org.name,
    'unit_id', v_unit.id, 'unit_name', v_unit.name, 'membership_role', v_invite.invite_role,
    'already_member', v_already_member);
end;
$$;

revoke all on function public.accept_organization_invite(text) from public, anon;
revoke all on function public.assign_course_to_unit(uuid, uuid, timestamptz) from public, anon;
grant execute on function public.accept_organization_invite(text) to authenticated;
grant execute on function public.assign_course_to_unit(uuid, uuid, timestamptz) to authenticated;
