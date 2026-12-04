-- Distinguish workspace administrators from ordinary learners in the workspace directory.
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
    'membership_role', case
      when m.membership_role in ('school_admin', 'corporate_admin') then m.membership_role
      when exists (select 1 from public.organization_unit_memberships um
        where um.organization_id = o.id and um.user_id = v_user_id and um.membership_role = 'class_admin') then 'class_admin'
      when exists (select 1 from public.organization_unit_memberships um
        where um.organization_id = o.id and um.user_id = v_user_id and um.membership_role = 'team_lead') then 'team_lead'
      else m.membership_role
    end,
    'can_administer', m.membership_role in ('school_admin', 'corporate_admin')
      or exists (select 1 from public.organization_unit_memberships um
        where um.organization_id = o.id and um.user_id = v_user_id and um.membership_role in ('class_admin', 'team_lead')),
    'created_at', o.created_at
  ) order by o.created_at desc), '[]'::jsonb)
  into v_result
  from public.organization_memberships m
  join public.organizations o on o.id = m.organization_id
  where m.user_id = v_user_id;

  return v_result;
end;
$$;
revoke all on function public.get_my_organization_workspaces() from public, anon;
grant execute on function public.get_my_organization_workspaces() to authenticated;
