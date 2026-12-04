alter table public.organization_unit_memberships alter column unit_id set not null;
alter table public.organization_invites alter column unit_id drop not null;