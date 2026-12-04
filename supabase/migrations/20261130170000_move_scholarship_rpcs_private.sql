begin;

create or replace function private.redeem_legacy_scholarship()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_email_verified boolean;
  v_full_name text;
  v_member public.legacy_cohort_members%rowtype;
  v_course_id uuid;
  v_course_slug text;
  v_existing_status text;
  v_enrollment_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select lower(btrim(u.email)), u.email_confirmed_at is not null
    into v_email, v_email_verified
  from auth.users u
  where u.id = v_user_id;

  if v_email is null or not coalesce(v_email_verified,false) then
    raise exception 'Verify the account email that received the scholarship invitation before redeeming' using errcode = '42501';
  end if;

  select nullif(btrim(p.full_name), '')
    into v_full_name
  from public.profiles p
  where p.id = v_user_id;

  select m.*
    into v_member
  from public.legacy_cohort_members m
  where lower(m.email) = v_email
    and m.invitation_status = 'invited'
    and m.scholarship_status = 'reserved'
    and m.invited_at is not null
    and coalesce(m.redemption_deadline_override, m.invited_at + interval '42 days') > now()
  for update;

  if not found then
    raise exception 'No active legacy scholarship was found for this account' using errcode = 'P0002';
  end if;

  select c.id, c.slug
    into v_course_id, v_course_slug
  from public.courses c
  where c.id = v_member.course_id
    and c.slug = 'workflow-and-business-process-automation'
    and c.status = 'published';

  if v_course_id is null then
    raise exception 'The scholarship course is not available yet' using errcode = 'P0002';
  end if;

  select e.id, e.status
    into v_enrollment_id, v_existing_status
  from public.course_enrollments e
  where e.user_id = v_user_id
    and e.course_id = v_course_id
  for update;

  if v_enrollment_id is null then
    insert into public.course_enrollments (user_id, course_id, status)
    values (v_user_id, v_course_id, 'active')
    returning id into v_enrollment_id;

    insert into public.course_enrollment_events (enrollment_id, user_id, event_type)
    values (v_enrollment_id, v_user_id, 'enrolled');
  elsif v_existing_status = 'withdrawn' then
    update public.course_enrollments
    set status = 'active', enrolled_at = now(), withdrawn_at = null
    where id = v_enrollment_id;

    insert into public.course_enrollment_events (enrollment_id, user_id, event_type)
    values (v_enrollment_id, v_user_id, 're_enrolled');
  end if;

  update public.legacy_cohort_members
  set user_id = v_user_id,
      full_name = coalesce(v_full_name, full_name),
      course_id = v_course_id,
      scholarship_status = 'redeemed',
      redeemed_at = coalesce(redeemed_at, now()),
      updated_at = now()
  where id = v_member.id;

  return jsonb_build_object(
    'success', true,
    'course_slug', v_course_slug,
    'enrollment_id', v_enrollment_id,
    'redeemed_at', coalesce(v_member.redeemed_at, now())
  );
end;
$$;

create or replace function public.redeem_legacy_scholarship()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.redeem_legacy_scholarship();
$$;

create or replace function private.manage_course_enrollment(
  p_course_slug text,
  p_action text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_course_id uuid;
  v_course_access_type text;
  v_enrollment_id uuid;
  v_status text;
  v_has_scholarship boolean := false;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_course_slug is null
     or p_course_slug !~ '^[a-z0-9-]{1,120}$'
     or p_action is null
     or p_action not in ('enrol', 'withdraw') then
    raise exception 'Invalid course enrolment request' using errcode = '22023';
  end if;

  if p_action = 'enrol' then
    select c.id, c.access_type
      into v_course_id, v_course_access_type
    from public.courses c
    where c.slug = p_course_slug
      and c.status = 'published';
  else
    select c.id, c.access_type
      into v_course_id, v_course_access_type
    from public.courses c
    where c.slug = p_course_slug;
  end if;

  if v_course_id is null then
    raise exception 'This course is not currently available' using errcode = 'P0002';
  end if;

  if p_action = 'enrol' and coalesce(v_course_access_type, 'unconfigured') <> 'free' then
    select exists (
      select 1
      from public.legacy_cohort_members m
      where m.user_id = v_user_id
        and m.course_id = v_course_id
        and m.scholarship_status in ('redeemed', 'completed')
    ) into v_has_scholarship;

    if not v_has_scholarship then
      raise exception 'Verified payment or an active scholarship is required before enrolling in this course'
        using errcode = '42501';
    end if;
  end if;

  select e.id, e.status
    into v_enrollment_id, v_status
  from public.course_enrollments e
  where e.user_id = v_user_id
    and e.course_id = v_course_id
  for update;

  if p_action = 'enrol' then
    if v_enrollment_id is null then
      insert into public.course_enrollments(user_id, course_id, status)
      values (v_user_id, v_course_id, 'active')
      on conflict (user_id, course_id) do nothing
      returning id into v_enrollment_id;

      if v_enrollment_id is null then
        select e.id, e.status
          into v_enrollment_id, v_status
        from public.course_enrollments e
        where e.user_id = v_user_id
          and e.course_id = v_course_id
        for update;
      else
        insert into public.course_enrollment_events(enrollment_id, user_id, event_type)
        values (v_enrollment_id, v_user_id, 'enrolled');
      end if;
    end if;

    if v_status = 'withdrawn' then
      update public.course_enrollments
      set status = 'active', enrolled_at = now(), withdrawn_at = null
      where id = v_enrollment_id;

      insert into public.course_enrollment_events(enrollment_id, user_id, event_type)
      values (v_enrollment_id, v_user_id, 're_enrolled');
    end if;
  else
    if v_enrollment_id is null or v_status <> 'active' then
      raise exception 'You are not actively enrolled in this course'
        using errcode = 'P0002';
    end if;

    update public.course_enrollments
    set status = 'withdrawn', withdrawn_at = now()
    where id = v_enrollment_id;

    insert into public.course_enrollment_events(enrollment_id, user_id, event_type)
    values (v_enrollment_id, v_user_id, 'withdrawn');
  end if;
end;
$$;

create or replace function public.manage_course_enrollment(
  p_course_slug text,
  p_action text
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.manage_course_enrollment(p_course_slug,p_action);
$$;

grant usage on schema private to authenticated;
revoke all on function private.redeem_legacy_scholarship() from public,anon;
revoke all on function private.manage_course_enrollment(text,text) from public,anon;
grant execute on function private.redeem_legacy_scholarship() to authenticated;
grant execute on function private.manage_course_enrollment(text,text) to authenticated;
revoke all on function public.redeem_legacy_scholarship() from public,anon;
revoke all on function public.manage_course_enrollment(text,text) from public,anon;
grant execute on function public.redeem_legacy_scholarship() to authenticated;
grant execute on function public.manage_course_enrollment(text,text) to authenticated;

commit;