drop policy if exists "Users can read organisations they belong to" on public.organizations;

create policy "Users can read active organisations they belong to"
on public.organizations
for select
to authenticated
using (public.is_organization_member(id));