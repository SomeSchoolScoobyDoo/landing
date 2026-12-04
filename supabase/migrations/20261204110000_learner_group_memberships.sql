-- Learners can see the institute classes and organisation teams they belong to.
create or replace function public.get_my_organization_units()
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
    'organization_id', o.id,
    'organization_name', o.name,
    'organization_type', o.organization_type,
    'organization_status', o.status,
    'verification_status', o.verification_status,
    'unit_id', u.id,
    'unit_name', u.name,
    'unit_type', u.unit_type,
    'membership_role', um.membership_role,
    'assigned_courses', (select count(*) from public.organization_unit_courses uc
      where uc.unit_id = u.id and uc.status = 'active'),
    'joined_at', um.created_at
  ) order by o.name, u.name), '[]'::jsonb)
  into v_result
  from public.organization_unit_memberships um
  join public.organization_units u on u.id = um.unit_id and u.status = 'active'
  join public.organizations o on o.id = um.organization_id
  where um.user_id = v_user_id
    and o.status in ('pending', 'active');

  return v_result;
end;
$$;

revoke all on function public.get_my_organization_units() from public, anon;
grant execute on function public.get_my_organization_units() to authenticated;
