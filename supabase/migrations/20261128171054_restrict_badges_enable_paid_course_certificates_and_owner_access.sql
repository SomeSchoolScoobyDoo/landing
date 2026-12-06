begin;

create or replace function public.award_course_badge_on_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_course_id uuid;
  v_course_title text;
  v_access_type text;
begin
  if new.completed_at is null then
    return new;
  end if;

  select m.course_id, c.title, c.access_type
    into v_course_id, v_course_title, v_access_type
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  where l.id = new.lesson_id
    and l.status = 'published'
    and m.status = 'published'
    and c.status = 'published';

  if v_course_id is null or v_access_type <> 'free' then
    return new;
  end if;

  if exists (
    select 1 from public.course_enrollments e
    where e.user_id = new.user_id
      and e.course_id = v_course_id
      and e.status = 'active'
  ) and not exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    where m.course_id = v_course_id
      and m.status = 'published'
      and l.status = 'published'
      and not exists (
        select 1 from public.lesson_progress p
        where p.user_id = new.user_id
          and p.lesson_id = l.id
          and p.completed_at is not null
      )
  ) then
    insert into public.course_badges(user_id, course_id, course_title, badge_title)
    values (new.user_id, v_course_id, v_course_title, v_course_title || ' Completion Badge')
    on conflict (user_id, course_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.award_course_badge_on_completion() from public, anon, authenticated;

update public.courses
set access_type = 'paid',
    certificate_enabled = true,
    updated_at = now()
where slug in (
  'prompt-engineering-and-ai-interaction',
  'ai-research-and-productivity',
  'ai-marketing-and-creative-production'
)
  and status = 'published';

update public.courses
set certificate_enabled = false,
    updated_at = now()
where access_type = 'free'
  and status = 'published';

update private.certificate_templates
set is_active = (version = 'original-slide-v2')
where version in ('original-slide-v1', 'original-slide-v2');

-- Eagle Eye uses a separate, service-role-only allowlist. Keep it distinct
-- from private.academy_admins, which is the source of approved academy admins.
create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null
);
alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from public, anon, authenticated;
grant all on public.platform_admins to service_role;

insert into public.platform_admins(user_id)
select user_id from private.academy_admins
on conflict (user_id) do nothing;

commit;