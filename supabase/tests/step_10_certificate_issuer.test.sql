-- Step 10 native certificate issuer security and integrity tests.
begin;
create extension if not exists pgtap with schema extensions;
select extensions.plan(70);

select extensions.has_table('public','course_certificates','formal certificate records table exists');
select extensions.has_table('public','certificate_email_deliveries','certificate email delivery records table exists');
select extensions.has_column('public','courses','certificate_enabled','course-level certificate eligibility is configurable');
select extensions.has_column('public','courses','certificate_requires_completion_review','course completion review uses completion terminology');
select extensions.has_column('public','assessments','required_for_certificate','mandatory certificate assessments are explicit');

select extensions.ok((select relrowsecurity from pg_class where oid='public.course_certificates'::regclass),'certificate records RLS is enabled');
select extensions.ok((select relrowsecurity from pg_class where oid='public.certificate_email_deliveries'::regclass),'certificate email RLS is enabled');
select extensions.ok(has_table_privilege('authenticated','public.course_certificates','SELECT'),'authenticated users can read certificates subject to owner RLS');
select extensions.ok(not has_table_privilege('authenticated','public.course_certificates','INSERT'),'learners cannot insert certificate records directly');
select extensions.ok(not has_table_privilege('authenticated','public.course_certificates','UPDATE'),'learners cannot update certificate records directly');
select extensions.ok(not has_table_privilege('authenticated','public.course_certificates','DELETE'),'learners cannot delete certificate records');
select extensions.ok(not has_table_privilege('anon','public.course_certificates','SELECT'),'anonymous users cannot enumerate certificate records');

select extensions.ok(not has_table_privilege('authenticated','public.certificate_email_deliveries','INSERT'),'learners cannot write email delivery status directly');
select extensions.ok(has_table_privilege('service_role','public.certificate_email_deliveries','INSERT'),'server-side email delivery can record attempts with service role');

select extensions.ok(has_function_privilege('authenticated','public.issue_course_certificate(uuid)','EXECUTE'),'authenticated learners can request their own certificate through the controlled function');
select extensions.ok(not has_function_privilege('anon','public.issue_course_certificate(uuid)','EXECUTE'),'anonymous users cannot issue certificates');
select extensions.ok(has_function_privilege('anon','public.verify_course_certificate(text)','EXECUTE'),'public verification is available without exposing the certificate table');
select extensions.ok(not has_function_privilege('anon','public.revoke_course_certificate(uuid,text)','EXECUTE'),'anonymous users cannot revoke certificates');
select extensions.ok(not has_function_privilege('anon','public.configure_course_certificate(uuid,boolean,uuid[],boolean,boolean)','EXECUTE'),'anonymous users cannot configure certificate eligibility');
select extensions.ok(has_function_privilege('authenticated','public.get_certificate_template_status()','EXECUTE'),'academy admins can inspect certificate template readiness');
select extensions.ok(not has_function_privilege('anon','public.get_certificate_template_status()','EXECUTE'),'anonymous users cannot inspect private template configuration');
select extensions.is((select is_active from private.certificate_templates where version='original-slide-v2'),true,'the approved original signed JPG template is active');

select extensions.ok(exists (
  select 1 from pg_indexes
  where schemaname='public' and indexname='course_certificates_one_valid_per_learner_course'
),'only one valid certificate per learner and course is allowed');

select extensions.ok(has_table_privilege('authenticated','public.lesson_progress','INSERT'),'learners can submit lesson progress subject to owner-scoped active-enrolment RLS');
select extensions.ok(has_table_privilege('authenticated','public.lesson_progress','UPDATE'),'learners can update lesson progress subject to owner-scoped active-enrolment RLS');
select extensions.ok(has_function_privilege('authenticated','public.mark_lesson_complete(uuid)','EXECUTE'),'learners can complete lessons through the validated completion function');
select extensions.ok(not has_function_privilege('anon','public.mark_lesson_complete(uuid)','EXECUTE'),'anonymous users cannot mark lessons complete');

select extensions.ok(exists (
  select 1 from pg_trigger
  where tgrelid='public.lesson_progress'::regclass
    and tgname='award_course_badge_after_lesson_completion'
    and not tgisinternal
),'existing course-completion badge trigger remains installed');
select extensions.ok(to_regclass('public.course_feedback') is not null,'existing course feedback table remains present');

insert into public.course_categories(id, slug, name)
values ('61000000-0000-4000-8000-000000000001', 'certificate-guard-category', 'Certificate Guard Category');
insert into public.courses(id, category_id, slug, title, status, access_type)
values ('62000000-0000-4000-8000-000000000001', '61000000-0000-4000-8000-000000000001', 'certificate-guard-course', 'Certificate Guard Course', 'published', 'free');
insert into public.course_modules(id, course_id, module_number, title, status)
values ('63000000-0000-4000-8000-000000000001', '62000000-0000-4000-8000-000000000001', 1, 'Practical module', 'published');
insert into public.lessons(id, module_id, lesson_number, title, status, content)
values ('64000000-0000-4000-8000-000000000001', '63000000-0000-4000-8000-000000000001', '1.1', 'Practical lesson', 'published', '{"practical_exercise":{"instructions":"Complete the exercise"}}'::jsonb);
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token, email_change, email_change_token_new, recovery_token)
values ('65000000-0000-4000-8000-000000000001','authenticated','authenticated','certificate-admin@example.test','',now(),now(),now(),'{}','{}',false,'','','','')
on conflict (id) do nothing;
insert into private.academy_admins(user_id) values ('65000000-0000-4000-8000-000000000001')
on conflict (user_id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
select extensions.throws_ok(
  $pgtap$select public.configure_course_certificate('62000000-0000-4000-8000-000000000001', true, array[]::uuid[], false, false)$pgtap$,
  '22023', null, 'admins cannot disable practical verification while practical exercises exist'
);
select public.configure_course_certificate('62000000-0000-4000-8000-000000000001', true, array[]::uuid[], true, false);
select extensions.is(
  (select certificate_enabled from public.courses where id='62000000-0000-4000-8000-000000000001'),
  true,
  'academy admins can enable certificates while retaining practical verification'
);
select extensions.is(
  (select certificate_requires_practical_verification from public.courses where id='62000000-0000-4000-8000-000000000001'),
  true,
  'practical verification remains required for a course with practical exercises'
);
reset role;


insert into public.profiles(id, full_name)
values ('65000000-0000-4000-8000-000000000001', 'Certificate Test Learner')
on conflict (id) do update set full_name = excluded.full_name;
insert into public.course_enrollments(id, user_id, course_id, status)
values ('66000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', '62000000-0000-4000-8000-000000000001', 'active')
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
select public.mark_lesson_complete('64000000-0000-4000-8000-000000000001');
reset role;

select extensions.is(
  (select count(*) from public.course_badges where user_id='65000000-0000-4000-8000-000000000001' and course_id='62000000-0000-4000-8000-000000000001'),
  1::bigint,
  'the existing completion badge is still awarded after validated lesson completion'
);

set local role authenticated;
select set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
select extensions.is(
  (select eligible from public.get_certificate_eligibility('62000000-0000-4000-8000-000000000001')),
  false,
  'certificate eligibility rejects a course with unverified practical exercises'
);
select extensions.ok(
  (select reason like '%practical exercises%' from public.get_certificate_eligibility('62000000-0000-4000-8000-000000000001')),
  'the learner receives the practical-verification reason'
);
select extensions.throws_ok(
  $pgtap$select * from public.issue_course_certificate('62000000-0000-4000-8000-000000000001')$pgtap$,
  'P0001', null, 'ineligible learners cannot issue certificates by calling the RPC directly'
);
reset role;

insert into public.course_certificates(
  id, certificate_number, user_id, course_id, enrollment_id, learner_name_snapshot,
  course_title_snapshot, recognition_text, template_version, requirements_snapshot
) values (
  '68000000-0000-4000-8000-000000000001',
  'KZA-0123456789ABCDEF0123',
  '65000000-0000-4000-8000-000000000001',
  '62000000-0000-4000-8000-000000000001',
  '66000000-0000-4000-8000-000000000001',
  'Certificate Test Learner',
  'Certificate Guard Course',
  'in recognition of successful completion of the Certificate Guard Course, including its required learning activities, practical tasks, and assessments.',
  'original-slide-v1',
  '{"test_fixture":true}'::jsonb
);

select extensions.is(
  (select certificate_title from public.course_certificates where certificate_number='KZA-0123456789ABCDEF0123'),
  'CERTIFICATE OF COMPLETION'::text,
  'new certificate records default to the Certificate of Completion title'
);

select extensions.is(
  (select status from public.verify_course_certificate('KZA-0123456789ABCDEF0123')),
  'valid'::text,
  'public verification returns the authoritative credential status'
);
select extensions.is(
  (select learner_name from public.verify_course_certificate('KZA-0123456789ABCDEF0123')),
  'Certificate Test Learner'::text,
  'public verification returns the learner name snapshot'
);
select extensions.is(
  (select course_title from public.verify_course_certificate('KZA-0123456789ABCDEF0123')),
  'Certificate Guard Course'::text,
  'public verification returns the course title snapshot'
);
select extensions.is(
  (select signatory_name from public.verify_course_certificate('KZA-0123456789ABCDEF0123')),
  'Chisom Okafor'::text,
  'public verification returns the sole authorised signatory'
);

create temporary table certificate_verify_probe(status text, learner_name text) on commit drop;
grant insert on certificate_verify_probe to anon;
set local role anon;
insert into certificate_verify_probe
select status, learner_name
from public.verify_course_certificate('KZA-0123456789ABCDEF0123');
reset role;
select extensions.is(
  (select status from certificate_verify_probe),
  'valid'::text,
  'anonymous visitors can verify a certificate without direct table access'
);


insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token, email_change, email_change_token_new, recovery_token)
values ('65100000-0000-4000-8000-000000000001','authenticated','authenticated','certificate-learner@example.test','',now(),now(),now(),'{}','{}',false,'','','','')
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','65100000-0000-4000-8000-000000000001',true);
select extensions.is(
  (select count(*) from public.course_certificates where certificate_number='KZA-0123456789ABCDEF0123'),
  0::bigint,
  'another learner cannot read someone else certificate record'
);
select extensions.throws_ok(
  $pgtap$select public.configure_course_certificate('62000000-0000-4000-8000-000000000001', true, array[]::uuid[], true, false)$pgtap$,
  '42501', null, 'non-admin learners cannot configure course certificate eligibility'
);
select extensions.throws_ok(
  $pgtap$select public.revoke_course_certificate('67000000-0000-4000-8000-000000000001', 'unauthorised test')$pgtap$,
  '42501', null, 'non-admin learners cannot revoke certificates'
);
select extensions.throws_ok(
  $pgtap$select * from public.reissue_course_certificate('65000000-0000-4000-8000-000000000001','62000000-0000-4000-8000-000000000001')$pgtap$,
  '42501', null, 'non-admin learners cannot reissue certificates'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
select extensions.lives_ok(
  $pgtap$select public.revoke_course_certificate('68000000-0000-4000-8000-000000000001', 'Revoked in database test')$pgtap$,
  'academy admins can revoke an issued certificate with a reason'
);
reset role;

select extensions.is(
  (select status from public.verify_course_certificate('KZA-0123456789ABCDEF0123')),
  'revoked'::text,
  'public verification reflects certificate revocation immediately'
);
select extensions.is(
  (select revocation_reason from public.course_certificates where certificate_number='KZA-0123456789ABCDEF0123'),
  'Revoked in database test'::text,
  'the authoritative certificate record retains its revocation reason'
);


insert into public.course_categories(id, slug, name)
values ('71000000-0000-4000-8000-000000000001', 'certificate-ready-category', 'Certificate Ready Category');
insert into public.courses(id, category_id, slug, title, status)
values ('72000000-0000-4000-8000-000000000001', '71000000-0000-4000-8000-000000000001', 'certificate-ready-course', 'Certificate Ready Course', 'published');
insert into public.course_modules(id, course_id, module_number, title, status)
values ('73000000-0000-4000-8000-000000000001', '72000000-0000-4000-8000-000000000001', 1, 'Foundations', 'published');
insert into public.lessons(id, module_id, lesson_number, title, status, content)
values ('74000000-0000-4000-8000-000000000001', '73000000-0000-4000-8000-000000000001', '1.1', 'Introduction', 'published', '{"body":"A theory lesson with no practical exercise."}'::jsonb);
insert into public.course_enrollments(id, user_id, course_id, status)
values ('75000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', '72000000-0000-4000-8000-000000000001', 'active');

set local role authenticated;
select set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
select extensions.lives_ok(
  $pgtap$select public.configure_course_certificate('72000000-0000-4000-8000-000000000001', true, array[]::uuid[], true, false)$pgtap$,
  'academy admin can enable a course that has no practical submission requirement'
);
select extensions.lives_ok(
  $pgtap$select public.set_certificate_template_active('original-slide-v1', true)$pgtap$,
  'academy admin can activate the template inside an isolated test transaction'
);
select extensions.lives_ok(
  $pgtap$select public.mark_lesson_complete('74000000-0000-4000-8000-000000000001')$pgtap$,
  'learner completes all published lessons for an eligible course'
);
select extensions.is(
  (select eligible from public.get_certificate_eligibility('72000000-0000-4000-8000-000000000001')),
  true,
  'a learner meeting all configured requirements is eligible'
);
select extensions.lives_ok(
  $pgtap$select * from public.issue_course_certificate('72000000-0000-4000-8000-000000000001')$pgtap$,
  'eligible learner can receive a native certificate'
);
select extensions.lives_ok(
  $pgtap$select * from public.issue_course_certificate('72000000-0000-4000-8000-000000000001')$pgtap$,
  'repeating the issuance request is idempotent'
);
select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='valid'),
  1::bigint,
  'duplicate issuance does not create a second valid certificate'
);
select extensions.lives_ok(
  $pgtap$select public.revoke_course_certificate((select id from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='valid'), 'Reissued in test')$pgtap$,
  'academy admin can revoke a valid certificate before reissue'
);
select extensions.lives_ok(
  $pgtap$select * from public.reissue_course_certificate('65000000-0000-4000-8000-000000000001','72000000-0000-4000-8000-000000000001')$pgtap$,
  'academy admin can reissue a revoked certificate when eligibility still holds'
);
select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='valid'),
  1::bigint,
  'reissue creates exactly one current valid certificate'
);
select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='revoked'),
  1::bigint,
  'reissue retains the prior certificate as revoked history'
);
select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='valid' and reissued_from_id is not null),
  1::bigint,
  'reissued certificate links to the prior credential'
);
select extensions.is(
  (select status from public.verify_course_certificate((select certificate_number from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='valid'))),
  'valid'::text,
  'public verification reports the reissued certificate as valid'
);
reset role;

insert into public.course_categories(id, slug, name)
values ('76000000-0000-4000-8000-000000000001', 'certificate-ready-category-two', 'Certificate Ready Category Two');
insert into public.courses(id, category_id, slug, title, status)
values ('77000000-0000-4000-8000-000000000001', '76000000-0000-4000-8000-000000000001', 'certificate-ready-course-two', 'Second Certificate Ready Course', 'published');
insert into public.course_modules(id, course_id, module_number, title, status)
values ('78000000-0000-4000-8000-000000000001', '77000000-0000-4000-8000-000000000001', 1, 'Foundations', 'published');
insert into public.lessons(id, module_id, lesson_number, title, status, content)
values ('79000000-0000-4000-8000-000000000001', '78000000-0000-4000-8000-000000000001', '1.1', 'Introduction', 'published', '{"body":"A second theory lesson without a practical exercise."}'::jsonb);
insert into public.course_enrollments(id, user_id, course_id, status)
values ('7a000000-0000-4000-8000-000000000001', '65000000-0000-4000-8000-000000000001', '77000000-0000-4000-8000-000000000001', 'active');

set local role authenticated;
select set_config('request.jwt.claim.sub','65000000-0000-4000-8000-000000000001',true);
select extensions.lives_ok(
  $pgtap$select public.configure_course_certificate('77000000-0000-4000-8000-000000000001', true, array[]::uuid[], true, false)$pgtap$,
  'academy admin can configure a second eligible course independently'
);
select extensions.lives_ok(
  $pgtap$select public.mark_lesson_complete('79000000-0000-4000-8000-000000000001')$pgtap$,
  'learner completes the second eligible course'
);
select extensions.is(
  (select eligible from public.get_certificate_eligibility('77000000-0000-4000-8000-000000000001')),
  true,
  'the second course is independently eligible for a certificate'
);
select extensions.lives_ok(
  $pgtap$select * from public.issue_course_certificate('77000000-0000-4000-8000-000000000001')$pgtap$,
  'the same learner can receive a certificate for a second eligible course'
);
reset role;

select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and status='valid'),
  2::bigint,
  'one learner can hold valid certificates for multiple eligible courses'
);
select extensions.is(
  (select count(distinct course_id) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and status='valid'),
  2::bigint,
  'each eligible course receives its own credential'
);
select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='72000000-0000-4000-8000-000000000001' and status='valid'),
  1::bigint,
  'issuing a second course certificate does not affect the first valid certificate'
);
select extensions.is(
  (select count(*) from public.course_certificates where user_id='65000000-0000-4000-8000-000000000001' and course_id='77000000-0000-4000-8000-000000000001' and status='valid'),
  1::bigint,
  'the second eligible course has exactly one valid certificate'
);

select * from extensions.finish();
rollback;
