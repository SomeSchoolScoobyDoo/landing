-- Assign published courses to institute classes and organisation teams.
-- Assigned courses automatically enrol current members; new invitees are enrolled
-- by a narrowly scoped trigger after their unit membership is created.

create table if not exists public.organization_unit_courses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  unit_id uuid not null references public.organization_units(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  assigned_by uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (unit_id, course_id),
  constraint organization_unit_course_org_match
    foreign key (organization_id, unit_id)
    references public.organization_units(organization_id, id)
    on delete cascade
);

create index if not exists organization_unit_courses_unit_status_idx
  on public.organization_unit_courses (unit_id, status, created_at desc);
create index if not exists organization_unit_courses_course_idx
  on public.organization_unit_courses (course_id, status);

create or replace function public.set_organization_unit_course_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists organization_unit_courses_set_updated_at on public.organization_unit_courses;
create trigger organization_unit_courses_set_updated_at
before update on public.organization_unit_courses
for each row execute function public.set_organization_unit_course_updated_at();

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
  on conflict do nothing;
  return new;
end;
$$;

revoke all on function public.enrol_new_unit_member_in_assigned_courses() from public, anon, authenticated;
drop trigger if exists organization_unit_member_auto_enrol on public.organization_unit_memberships;
create trigger organization_unit_member_auto_enrol
after insert on public.organization_unit_memberships
for each row execute function public.enrol_new_unit_member_in_assigned_courses();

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
  on conflict do nothing;

  get diagnostics v_enrolled = row_count;

  insert into public.audit_events (actor_user_id, organization_id, action, target_type, target_id, metadata)
  values (v_user_id, v_org.id, 'organization.course.assigned', 'course', p_course_id::text,
    jsonb_build_object('unit_id', p_unit_id, 'due_at', p_due_at, 'new_enrolments', v_enrolled));

  return jsonb_build_object(
    'id', v_assignment.id, 'course_id', v_course.id, 'title', v_course.title,
    'slug', v_course.slug, 'new_enrolments', v_enrolled
  );
end;
$$;

create or replace function public.list_organization_unit_courses(p_unit_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_courses jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if not public.can_manage_organization_unit(p_unit_id) then
    raise exception 'You cannot view learning assignments for this group' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'assignment_id', uc.id,
    'course_id', c.id,
    'slug', c.slug,
    'title', c.title,
    'summary', c.summary,
    'due_at', uc.due_at,
    'assigned_at', uc.created_at,
    'member_count', (select count(*) from public.organization_unit_memberships um where um.unit_id = uc.unit_id),
    'enrolled_count', (select count(*) from public.organization_unit_memberships um
      join public.course_enrollments ce on ce.user_id = um.user_id and ce.course_id = uc.course_id and ce.status = 'active'
      where um.unit_id = uc.unit_id),
    'completed_members', (select count(*) from public.organization_unit_memberships um
      where um.unit_id = uc.unit_id
        and exists (
          select 1
          from public.course_modules cm
          join public.lessons l on l.module_id = cm.id and l.status = 'published'
          where cm.course_id = uc.course_id and cm.status = 'published'
          group by cm.course_id
          having count(*) > 0
            and count(*) = (
              select count(*) from public.course_modules cm2
              join public.lessons l2 on l2.module_id = cm2.id
              where cm2.course_id = uc.course_id and cm2.status = 'published' and l2.status = 'published'
                and exists (
                  select 1 from public.lesson_progress lp
                  where lp.user_id = um.user_id and lp.lesson_id = l2.id and lp.completed_at is not null
                )
            )
        )
    )
  ) order by uc.created_at desc), '[]'::jsonb)
  into v_courses
  from public.organization_unit_courses uc
  join public.courses c on c.id = uc.course_id
  where uc.unit_id = p_unit_id and uc.status = 'active';

  return v_courses;
end;
$$;

alter table public.organization_unit_courses enable row level security;
revoke all on public.organization_unit_courses from anon, authenticated;
grant all on public.organization_unit_courses to service_role;

revoke all on function public.assign_course_to_unit(uuid, uuid, timestamptz) from public, anon;
revoke all on function public.list_organization_unit_courses(uuid) from public, anon;
grant execute on function public.assign_course_to_unit(uuid, uuid, timestamptz) to authenticated;
grant execute on function public.list_organization_unit_courses(uuid) to authenticated;
