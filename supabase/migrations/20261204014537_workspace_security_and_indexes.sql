-- Index foreign-key columns used by the new workspace hierarchy and verification flow.
create index if not exists organization_units_created_by_idx
  on public.organization_units (created_by);
create index if not exists organization_unit_memberships_org_unit_idx
  on public.organization_unit_memberships (organization_id, unit_id);
create index if not exists organization_unit_memberships_org_idx
  on public.organization_unit_memberships (organization_id);
create index if not exists organization_unit_memberships_added_by_idx
  on public.organization_unit_memberships (added_by);
create index if not exists organization_invites_org_unit_idx
  on public.organization_invites (organization_id, unit_id);
create index if not exists organization_invites_created_by_idx
  on public.organization_invites (created_by);
create index if not exists organization_unit_courses_org_unit_idx
  on public.organization_unit_courses (organization_id, unit_id);
create index if not exists organization_unit_courses_org_idx
  on public.organization_unit_courses (organization_id);
create index if not exists organization_unit_courses_assigned_by_idx
  on public.organization_unit_courses (assigned_by);
create index if not exists organization_verification_events_actor_idx
  on public.organization_verification_events (actor_user_id);
create index if not exists organization_verification_events_request_idx
  on public.organization_verification_events (request_id);

-- These tables intentionally have no direct authenticated/anonymous table grants.
-- Their RLS-without-policies posture is deliberate: callers use guarded RPCs only.
comment on table public.organization_units is
  'Private tenant data. Direct client table access is revoked; use permission-checked workspace RPCs.';
comment on table public.organization_unit_memberships is
  'Private tenant membership data. Direct client table access is revoked; use permission-checked workspace RPCs.';
comment on table public.organization_invites is
  'Private invitation hashes and recipient restrictions. Direct client table access is revoked; use token-checked invitation RPCs.';
comment on table public.organization_unit_courses is
  'Private learning assignments. Direct client table access is revoked; use permission-checked assignment RPCs.';
comment on table public.organization_verification_requests is
  'Private verification applications. Direct client table access is revoked; use applicant and academy-admin RPCs.';
comment on table public.organization_verification_events is
  'Private verification audit history. Direct client table access is revoked; use academy-admin RPCs.';

comment on function public.create_organization_unit(uuid, text, text) is
  'Intentional SECURITY DEFINER RPC. Checks authenticated workspace-admin role and enforces plan group limits; empty search_path.';
comment on function public.create_organization_invite(uuid, uuid, text, text, text, integer, timestamptz) is
  'Intentional SECURITY DEFINER RPC. Checks workspace or unit admin role, invite role, email restriction, expiry, member and admin seat limits; empty search_path.';
comment on function public.preview_organization_invite(text) is
  'Intentional authenticated SECURITY DEFINER RPC. Requires auth.uid and returns only safe invite metadata for a SHA-256 token hash; empty search_path.';
comment on function public.accept_organization_invite(text) is
  'Intentional SECURITY DEFINER RPC. Requires authenticated user, validates token, expiry, revocation, email, workspace verification and member limits before membership creation; empty search_path.';
comment on function public.get_organization_workspace(uuid) is
  'Intentional SECURITY DEFINER RPC. Returns tenant-wide metrics only to general admins and scoped units to class admins or team leads; empty search_path.';
comment on function public.get_organization_unit_roster(uuid) is
  'Intentional SECURITY DEFINER RPC. Exposes roster and learner activity only to the general admin or the unit administrator; empty search_path.';
comment on function public.list_organization_invites(uuid) is
  'Intentional SECURITY DEFINER RPC. Lists invitation metadata only for the general admin or permitted unit administrators; empty search_path.';
comment on function public.revoke_organization_invite(uuid) is
  'Intentional SECURITY DEFINER RPC. Revokes only invitations owned by the caller workspace or assigned unit; empty search_path.';
comment on function public.assign_course_to_unit(uuid, uuid, timestamptz) is
  'Intentional SECURITY DEFINER RPC. Checks class/team administrator permissions, published free-course status and plan limits before enrolment; empty search_path.';
comment on function public.list_organization_unit_courses(uuid) is
  'Intentional SECURITY DEFINER RPC. Returns assigned-course and completion aggregates only to the unit administrator or general admin; empty search_path.';
comment on function public.get_my_organization_units() is
  'Intentional SECURITY DEFINER RPC. Returns only the authenticated user own group memberships; empty search_path.';
comment on function public.submit_organization_verification_request(uuid, text, text, text, text, timestamptz) is
  'Intentional SECURITY DEFINER RPC. Accepts verification requests only from general workspace admins; empty search_path.';
comment on function public.list_platform_organization_verification_requests() is
  'Intentional SECURITY DEFINER RPC. Requires an academy-admin identity before returning verification applications; empty search_path.';
comment on function public.review_organization_verification_request(uuid, text, text, text) is
  'Intentional SECURITY DEFINER RPC. Requires academy-admin identity and reviewer/applicant separation before activating a workspace; empty search_path.';
comment on function public.can_manage_organization(uuid) is
  'Internal SECURITY DEFINER permission helper. Direct execution is revoked from authenticated clients; invoked only by guarded RPCs.';
comment on function public.can_manage_organization_unit(uuid) is
  'Internal SECURITY DEFINER permission helper. Direct execution is revoked from authenticated clients; invoked only by guarded RPCs.';
