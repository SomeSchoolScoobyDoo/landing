begin;

drop function if exists public.publish_c08_course();
drop function if exists private.publish_c08_course();

create function private.publish_c08_course(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_id uuid;
  v_status text;
  v_access_type text;
  v_certificate_enabled boolean;
  v_practical_required boolean;
  v_modules integer;
  v_lessons integer;
  v_assessments integer;
  v_questions integer;
  v_answer_keys integer;
  v_required_assessments integer;
  v_capstone_tasks integer;
  v_attempts integer;
  v_enrollments integer;
begin
  if auth.uid() is null or not public.is_academy_admin() then
    raise exception 'Academy administrator access is required' using errcode = '42501';
  end if;
  if p_confirmation is distinct from 'PUBLISH C08' then
    raise exception 'Type PUBLISH C08 to confirm course publication' using errcode = '22023';
  end if;

  select c.id,c.status,c.access_type,c.certificate_enabled,c.certificate_requires_practical_verification
    into v_course_id,v_status,v_access_type,v_certificate_enabled,v_practical_required
  from public.courses c
  where c.slug='workflow-and-business-process-automation'
  for update;

  if v_course_id is null then
    raise exception 'C08 course record was not found' using errcode = 'P0002';
  end if;
  if v_status='published' then
    return jsonb_build_object('success',true,'already_published',true,'course_id',v_course_id);
  end if;

  select count(*) into v_modules from public.course_modules m where m.course_id=v_course_id;
  select count(*) into v_lessons
  from public.lessons l join public.course_modules m on m.id=l.module_id where m.course_id=v_course_id;
  select count(*) into v_assessments from public.assessments a where a.course_id=v_course_id;
  select count(*) into v_questions
  from public.assessment_questions q join public.assessments a on a.id=q.assessment_id where a.course_id=v_course_id;
  select count(*) into v_answer_keys
  from public.assessment_answer_keys k
  join public.assessment_questions q on q.id=k.question_id
  join public.assessments a on a.id=q.assessment_id where a.course_id=v_course_id;
  select count(*) into v_required_assessments
  from public.assessments a where a.course_id=v_course_id and a.required_for_certificate;
  select count(*) into v_capstone_tasks
  from public.lessons l join public.course_modules m on m.id=l.module_id
  where m.course_id=v_course_id
    and coalesce((l.content->'practical_exercise'->>'verification_required')::boolean,false);
  select count(*) into v_attempts
  from public.assessment_attempts aa join public.assessments a on a.id=aa.assessment_id where a.course_id=v_course_id;
  select count(*) into v_enrollments from public.course_enrollments e where e.course_id=v_course_id;

  if v_modules<>8 or v_lessons<>24 or v_assessments<>33
     or v_questions<>84 or v_answer_keys<>84 or v_required_assessments<>9
     or v_capstone_tasks<>1 then
    raise exception 'C08 publishing checks failed: modules %, lessons %, assessments %, questions %, answer keys %, required assessments %, capstone tasks %',
      v_modules,v_lessons,v_assessments,v_questions,v_answer_keys,v_required_assessments,v_capstone_tasks;
  end if;
  if v_access_type<>'paid' or not v_certificate_enabled or not v_practical_required then
    raise exception 'C08 must remain paid, certificate-enabled and practical-verification-enabled';
  end if;
  if v_attempts>0 or v_enrollments>0 then
    raise exception 'C08 cannot be bulk-published after learner attempts or enrolments exist';
  end if;

  update public.assessments set status='published',updated_at=now() where course_id=v_course_id;
  update public.lessons l set status='published',updated_at=now()
  from public.course_modules m where l.module_id=m.id and m.course_id=v_course_id;
  update public.course_modules set status='published',updated_at=now() where course_id=v_course_id;
  update public.courses set status='published',published_at=coalesce(published_at,now()),updated_at=now() where id=v_course_id;

  return jsonb_build_object(
    'success',true,'already_published',false,'course_id',v_course_id,
    'modules',v_modules,'lessons',v_lessons,'assessments',v_assessments,
    'questions',v_questions,'protected_answer_keys',v_answer_keys,
    'required_assessments',v_required_assessments,'required_capstone_tasks',v_capstone_tasks
  );
end;
$$;

create function public.publish_c08_course(p_confirmation text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.publish_c08_course(p_confirmation);
$$;

grant usage on schema private to authenticated;
revoke all on function private.publish_c08_course(text) from public,anon;
grant execute on function private.publish_c08_course(text) to authenticated;
revoke all on function public.publish_c08_course(text) from public,anon;
grant execute on function public.publish_c08_course(text) to authenticated;

commit;