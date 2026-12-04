-- Self-service institute/organisation verification requests and academy review queue.
create or replace function public.submit_organization_verification_request(
  p_organization_id uuid,
  p_contact_name text,
  p_applicant_position text,
  p_operating_address text,
  p_reason text,
  p_requested_call_at timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_org public.organizations%rowtype;
  v_request public.organization_verification_requests%rowtype;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not public.can_manage_organization(p_organization_id) then
    raise exception 'Only a general workspace administrator can request verification' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_contact_name, ''))) not between 2 and 120
    or char_length(btrim(coalesce(p_applicant_position, ''))) not between 2 and 120
    or char_length(btrim(coalesce(p_operating_address, ''))) not between 5 and 500
    or char_length(btrim(coalesce(p_reason, ''))) not between 10 and 2000 then
    raise exception 'Complete all verification details with valid lengths' using errcode = '22023';
  end if;
  if p_requested_call_at is not null and (p_requested_call_at < now() + interval '1 hour' or p_requested_call_at > now() + interval '60 days') then
    raise exception 'Choose a call time between one hour and 60 days from now' using errcode = '22023';
  end if;

  select * into v_org from public.organizations where id = p_organization_id and status in ('pending', 'active');
  if not found then raise exception 'Workspace not found' using errcode = 'P0002'; end if;
  if v_org.verification_status = 'verified' then
    raise exception 'This workspace is already verified' using errcode = 'P0001';
  end if;

  select * into v_request
  from public.organization_verification_requests
  where organization_id = p_organization_id
    and status in ('pending', 'scheduled', 'under_review', 'needs_information')
  order by submitted_at desc
  limit 1;
  if found then
    return jsonb_build_object('id', v_request.id, 'status', v_request.status, 'already_submitted', true);
  end if;

  insert into public.organization_verification_requests (
    organization_id, applicant_user_id, method, status, contact_name,
    applicant_position, operating_address, reason, requested_call_at
  ) values (
    p_organization_id, v_user_id, 'call', 'pending', btrim(p_contact_name),
    btrim(p_applicant_position), btrim(p_operating_address), btrim(p_reason), p_requested_call_at
  ) returning * into v_request;

  update public.organizations
  set verification_status = 'pending', updated_at = now()
  where id = p_organization_id;

  insert into public.organization_verification_events (
    organization_id, request_id, actor_user_id, event_type, from_status, to_status, details
  ) values (
    p_organization_id, v_request.id, v_user_id, 'verification.request_submitted',
    v_org.verification_status, 'pending',
    jsonb_build_object('method', 'call', 'contact_name', v_request.contact_name)
  );

  return jsonb_build_object('id', v_request.id, 'status', v_request.status, 'already_submitted', false);
end;
$$;

create or replace function public.list_platform_organization_verification_requests()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if (select auth.uid()) is null or not public.is_academy_admin() then
    raise exception 'Academy administrator access required' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', r.id,
    'organization_id', r.organization_id,
    'organization_name', o.name,
    'organization_type', o.organization_type,
    'organization_status', o.status,
    'verification_status', o.verification_status,
    'plan_tier', o.plan_tier,
    'method', r.method,
    'status', r.status,
    'contact_name', r.contact_name,
    'applicant_position', r.applicant_position,
    'operating_address', r.operating_address,
    'reason', r.reason,
    'requested_call_at', r.requested_call_at,
    'reviewer_notes', r.reviewer_notes,
    'decision_reason', r.decision_reason,
    'submitted_at', r.submitted_at
  ) order by r.submitted_at desc), '[]'::jsonb)
  into v_result
  from public.organization_verification_requests r
  join public.organizations o on o.id = r.organization_id
  where r.status in ('pending', 'scheduled', 'under_review', 'needs_information', 'rejected', 'verified');

  return v_result;
end;
$$;

create or replace function public.review_organization_verification_request(
  p_request_id uuid,
  p_decision text,
  p_reviewer_notes text default '',
  p_decision_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_request public.organization_verification_requests%rowtype;
  v_org public.organizations%rowtype;
  v_org_status text;
  v_verification_status text;
begin
  if v_user_id is null or not public.is_academy_admin() then
    raise exception 'Academy administrator access required' using errcode = '42501';
  end if;
  if p_decision not in ('verified', 'rejected', 'needs_information') then
    raise exception 'Choose a valid verification decision' using errcode = '22023';
  end if;
  if char_length(coalesce(p_reviewer_notes, '')) > 4000
    or char_length(coalesce(p_decision_reason, '')) > 2000 then
    raise exception 'Review notes are too long' using errcode = '22023';
  end if;

  select * into v_request
  from public.organization_verification_requests
  where id = p_request_id
  for update;
  if not found then raise exception 'Verification request not found' using errcode = 'P0002'; end if;
  select * into v_org from public.organizations where id = v_request.organization_id for update;

  if v_request.status in ('verified', 'rejected') then
    raise exception 'This verification request has already been decided' using errcode = 'P0001';
  end if;

  update public.organization_verification_requests
  set status = p_decision,
      reviewer_user_id = v_user_id,
      reviewer_notes = nullif(btrim(coalesce(p_reviewer_notes, '')), ''),
      decision_reason = nullif(btrim(coalesce(p_decision_reason, '')), ''),
      reviewed_at = case when p_decision in ('verified', 'rejected') then now() else null end,
      updated_at = now()
  where id = p_request_id;

  if p_decision = 'verified' then
    v_org_status := 'active';
    v_verification_status := 'verified';
    update public.organizations
    set status = 'active', verification_status = 'verified', verified_at = now(),
        verification_method = case when v_request.method = 'call' then 'manual_call' else 'manual_documents' end,
        updated_at = now()
    where id = v_org.id;
  elsif p_decision = 'rejected' then
    v_org_status := 'pending';
    v_verification_status := 'rejected';
    update public.organizations
    set status = 'pending', verification_status = 'rejected', verified_at = null,
        verification_method = null, updated_at = now()
    where id = v_org.id;
  else
    v_org_status := 'pending';
    v_verification_status := 'pending';
    update public.organizations
    set status = 'pending', verification_status = 'pending', updated_at = now()
    where id = v_org.id;
  end if;

  insert into public.organization_verification_events (
    organization_id, request_id, actor_user_id, event_type, from_status, to_status, details
  ) values (
    v_org.id, p_request_id, v_user_id, 'verification.' || p_decision,
    v_org.verification_status, v_verification_status,
    jsonb_build_object('reviewer_notes', nullif(btrim(coalesce(p_reviewer_notes, '')), ''),
      'decision_reason', nullif(btrim(coalesce(p_decision_reason, '')), ''))
  );

  return jsonb_build_object('request_id', p_request_id, 'organization_id', v_org.id,
    'organization_status', v_org_status, 'verification_status', v_verification_status);
end;
$$;

revoke all on function public.submit_organization_verification_request(uuid, text, text, text, text, timestamptz) from public, anon;
revoke all on function public.list_platform_organization_verification_requests() from public, anon;
revoke all on function public.review_organization_verification_request(uuid, text, text, text) from public, anon;
grant execute on function public.submit_organization_verification_request(uuid, text, text, text, text, timestamptz) to authenticated;
grant execute on function public.list_platform_organization_verification_requests() to authenticated;
grant execute on function public.review_organization_verification_request(uuid, text, text, text) to authenticated;
