-- Keep invite preview behind authentication and return no invited email address.
-- The random token is still required, but a copied link should not disclose a
-- recipient's personal email before the person signs in.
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
  v_email text := lower(coalesce((select auth.jwt() ->> 'email'), ''));
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to view this invitation' using errcode = '28000';
  end if;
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
    'email_restricted', v_invite.invited_email is not null,
    'email_matches_current_user', v_invite.invited_email is null or lower(v_invite.invited_email) = v_email,
    'expires_at', v_invite.expires_at,
    'status', v_status
  );
end;
$$;

revoke all on function public.preview_organization_invite(text) from public, anon;
grant execute on function public.preview_organization_invite(text) to authenticated;

-- These helpers are only implementation details of the guarded RPCs, not API actions.
revoke all on function public.can_manage_organization(uuid) from public, anon, authenticated;
revoke all on function public.can_manage_organization_unit(uuid) from public, anon, authenticated;
