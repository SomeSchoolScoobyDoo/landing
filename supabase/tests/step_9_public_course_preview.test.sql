-- Step 9 public curriculum preview RPC access-control and output tests.
begin;
create extension if not exists pgtap with schema extensions;
select extensions.plan(17);

select extensions.ok(
  to_regprocedure('public.get_public_course_module_preview(text)') is not null,
  'public module-preview function exists'
);
select extensions.ok((
  select not prosecdef and provolatile='s'
  from pg_proc where oid='public.get_public_course_module_preview(text)'::regprocedure
),'module preview is a stable invoker function governed by table grants and RLS');
select extensions.ok(
  has_function_privilege('anon','public.get_public_course_module_preview(text)','EXECUTE'),
  'anonymous visitors can call the safe module-preview function'
);
select extensions.ok(
  has_function_privilege('authenticated','public.get_public_course_module_preview(text)','EXECUTE'),
  'signed-in learners can call the safe module-preview function'
);

select extensions.ok(
  to_regprocedure('public.get_public_course_lesson_title_preview(text)') is not null,
  'public lesson-title preview function exists'
);
select extensions.ok((
  select not prosecdef and provolatile='s'
  from pg_proc where oid='public.get_public_course_lesson_title_preview(text)'::regprocedure
),'lesson-title preview is a stable invoker wrapper over a controlled definer function');
select extensions.ok(
  has_function_privilege('anon','public.get_public_course_lesson_title_preview(text)','EXECUTE'),
  'anonymous visitors can call the safe lesson-title preview function'
);
select extensions.ok(
  has_function_privilege('authenticated','public.get_public_course_lesson_title_preview(text)','EXECUTE'),
  'signed-in learners can call the safe lesson-title preview function'
);

select extensions.ok(
  has_table_privilege('anon','public.course_modules','SELECT'),
  'anonymous visitors can read published module structure through its RLS policy'
);
select extensions.ok(
  not has_table_privilege('anon','public.lessons','SELECT'),
  'anonymous visitors cannot read lesson records or lesson bodies directly'
);
select extensions.ok(
  not has_function_privilege('anon','public.get_public_course_preview(text)','EXECUTE'),
  'the retired broad course-preview function is not publicly executable'
);

insert into public.course_categories (slug, name)
values ('step9-preview-test-category', 'Step 9 Preview Test');

insert into public.courses (category_id, slug, title, status, access_type)
select id, 'step9-preview-test-course', 'Step 9 Preview Test Course', 'published', 'free'
from public.course_categories
where slug = 'step9-preview-test-category';

insert into public.courses (category_id, slug, title, status, access_type)
select id, 'step9-preview-draft-course', 'Step 9 Draft Preview Course', 'draft', 'free'
from public.course_categories
where slug = 'step9-preview-test-category';

insert into public.course_modules (course_id, module_number, title, goal, status, display_order)
select id, 1, 'Published Module', 'Published module goal', 'published', 1
from public.courses where slug = 'step9-preview-test-course';

insert into public.course_modules (course_id, module_number, title, goal, status, display_order)
select id, 2, 'Draft Module', 'Hidden module goal', 'draft', 2
from public.courses where slug = 'step9-preview-test-course';

insert into public.lessons (module_id, lesson_number, title, estimated_minutes, content, status, display_order)
select id, '0', 'Intro Without Sample Text', 5, '{}'::jsonb, 'published', 0
from public.course_modules where title = 'Published Module';

insert into public.lessons (module_id, lesson_number, title, estimated_minutes, content, status, display_order)
select id, '1', 'First Published Lesson', 10,
  jsonb_build_object('simple_explanation', repeat('A', 1300)), 'published', 1
from public.course_modules where title = 'Published Module';

insert into public.lessons (module_id, lesson_number, title, estimated_minutes, content, status, display_order)
select id, '2', 'Second Published Lesson', 12,
  jsonb_build_object('simple_explanation', 'Second lesson text'), 'published', 2
from public.course_modules where title = 'Published Module';

insert into public.lessons (module_id, lesson_number, title, estimated_minutes, content, status, display_order)
select id, '3', 'Draft Lesson', 12,
  jsonb_build_object('simple_explanation', 'Hidden draft text'), 'draft', 3
from public.course_modules where title = 'Published Module';

insert into public.lessons (module_id, lesson_number, title, estimated_minutes, content, status, display_order)
select id, '1', 'Lesson In Draft Module', 12,
  jsonb_build_object('simple_explanation', 'Hidden module lesson'), 'published', 1
from public.course_modules where title = 'Draft Module';

set local role anon;
select extensions.is(
  (select count(*) from public.get_public_course_module_preview('step9-preview-test-course')),
  1::bigint,
  'module preview returns only the published module'
);
select extensions.is(
  (select array_agg(module_title order by module_number)
   from public.get_public_course_module_preview('step9-preview-test-course')),
  array['Published Module']::text[],
  'module preview exposes the published module title only'
);
select extensions.is(
  (select array_agg(lesson_title order by lesson_number)
   from public.get_public_course_lesson_title_preview('step9-preview-test-course')),
  array['Intro Without Sample Text','First Published Lesson','Second Published Lesson']::text[],
  'lesson-title preview returns published lesson titles in order and omits draft lessons'
);
select extensions.ok(
  not (select proargnames @> array['content']::text[]
       from pg_proc where oid='public.get_public_course_lesson_title_preview(text)'::regprocedure),
  'lesson-title preview does not expose lesson content'
);
select extensions.ok(
  (select count(*)=0 from public.get_public_course_module_preview('step9-preview-draft-course'))
  and (select count(*)=0 from public.get_public_course_lesson_title_preview('step9-preview-draft-course'))
  and (select count(*)=0 from public.get_public_course_module_preview('not-a-real-course'))
  and (select count(*)=0 from public.get_public_course_lesson_title_preview('not-a-real-course')),
  'draft and unknown courses return no public curriculum preview'
);
select extensions.is(
  (select count(*) from public.course_modules where course_id=(
    select id from public.courses where slug='step9-preview-test-course'
  )),
  1::bigint,
  'direct anonymous module reads are filtered to published modules by RLS'
);
reset role;

select * from extensions.finish();
rollback;