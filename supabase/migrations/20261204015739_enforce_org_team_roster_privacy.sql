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

  -- General institute admins may see class rosters. General organisation admins
  -- receive aggregate team progress only; team leads see their own team roster.
  if public.can_manage_organization(v_org.id) then
    if v_org.organization_type <> 'school' then
      raise exception 'Organisation administrators can view team progress summaries, not individual team rosters' using errcode = '42501';
    end if;
  elsif not public.can_manage_organization_unit(v_unit.id) then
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
comment on function public.get_organization_unit_roster(uuid) is
  'Intentional SECURITY DEFINER RPC. Institute-wide admins may see class rosters; class admins and team leads see their own group roster; organisation-wide admins see team progress aggregates but not individual team rosters. Empty search_path.';