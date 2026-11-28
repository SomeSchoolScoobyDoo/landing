-- Beta tester appreciation certificates must stay closed before launch and issue once after launch.
begin;
create extension if not exists pgtap with schema extensions;
select extensions.plan(26);

select extensions.has_table('public','beta_testers','beta tester registry exists separately from learner certificates');
select extensions.has_table('public','beta_tester_certificate_release','tester certificate launch gate exists');
select extensions.ok(
  (select relrowsecurity from pg_class where oid='public.beta_tester_certificate_release'::regclass),
  'the launch gate has row-level security enabled'
);
select extensions.ok(not has_table_privilege('anon','public.beta_tester_certificate_release','SELECT'),
  'anonymous users cannot inspect the launch gate');
select extensions.ok(not has_table_privilege('authenticated','public.beta_tester_certificate_release','SELECT'),
  'authenticated users cannot inspect or alter the launch gate directly');
select extensions.ok(not has_table_privilege('authenticated','public.beta_tester_certificate_release','UPDATE'),
  'authenticated users cannot open the launch gate directly');
select extensions.ok(has_table_privilege('service_role','public.beta_testers','SELECT'),
  'the server-side Eagle Eye client can read the beta tester registry');
select extensions.ok(has_table_privilege('service_role','public.beta_tester_certificate_release','SELECT'),
  'the server-side Eagle Eye client can read the launch gate');

select extensions.ok(not has_function_privilege('anon','public.set_beta_tester_certificate_eligible(uuid)','EXECUTE'),
  'anonymous users cannot mark testers eligible');
select extensions.ok(has_function_privilege('authenticated','public.set_beta_tester_certificate_eligible(uuid)','EXECUTE'),
  'authenticated owners can use the guarded eligibility function');
select extensions.ok(not has_function_privilege('anon','public.issue_beta_tester_appreciation_certificate(uuid)','EXECUTE'),
  'anonymous users cannot issue appreciation certificates');
select extensions.ok(has_function_privilege('authenticated','public.issue_beta_tester_appreciation_certificate(uuid)','EXECUTE'),
  'authenticated owners can use the guarded issuance function');

select extensions.is(
  (select public_launch_live from public.beta_tester_certificate_release where id=true),
  false,
  'the launch gate defaults to closed'
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token,
  email_change, email_change_token_new, recovery_token
) values (
  '8a000000-0000-4000-8000-000000000001','authenticated','authenticated',
  'beta-certificate-owner@example.test','',now(),now(),now(),'{}','{}',false,'','','',''
) on conflict (id) do nothing;

insert into public.platform_admins(user_id)
values ('8a000000-0000-4000-8000-000000000001')
on conflict (user_id) do nothing;

insert into public.beta_testers (
  id, full_name, tester_status, certificate_status, notes, created_at, updated_at
) values (
  '8b000000-0000-4000-8000-000000000001',
  'Sample Beta Tester',
  'active',
  'pending_launch',
  'Rollback-only pgTAP fixture',
  now(),
  now()
);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data, is_super_admin, confirmation_token,
  email_change, email_change_token_new, recovery_token
) values (
  '8a000000-0000-4000-8000-000000000002','authenticated','authenticated',
  'beta-certificate-non-owner@example.test','',now(),now(),now(),'{}','{}',false,'','','',''
) on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','8a000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"8a000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
select extensions.throws_ok(
  $pgtap$select public.set_beta_tester_certificate_eligible('8b000000-0000-4000-8000-000000000001')$pgtap$,
  'P0001',
  'Owner access required.',
  'ordinary authenticated users cannot mark testers eligible'
);
select extensions.throws_ok(
  $pgtap$select public.issue_beta_tester_appreciation_certificate('8b000000-0000-4000-8000-000000000001')$pgtap$,
  'P0001',
  'Owner access required.',
  'ordinary authenticated users cannot issue tester appreciation certificates'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','8a000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"8a000000-0000-4000-8000-000000000001","role":"authenticated"}',true);

select extensions.throws_ok(
  $pgtap$select public.set_beta_tester_certificate_eligible('8b000000-0000-4000-8000-000000000001')$pgtap$,
  'P0001',
  'Public launch has not been marked live. Tester certificates remain locked.',
  'eligibility cannot be enabled before public launch'
);
select extensions.throws_ok(
  $pgtap$select public.issue_beta_tester_appreciation_certificate('8b000000-0000-4000-8000-000000000001')$pgtap$,
  'P0001',
  'Public launch has not been marked live. Tester certificates remain locked.',
  'appreciation certificates cannot be issued before public launch'
);
reset role;

select extensions.is(
  (select certificate_status from public.beta_testers where id='8b000000-0000-4000-8000-000000000001'),
  'pending_launch'::text,
  'blocked pre-launch actions leave tester eligibility unchanged'
);
select extensions.is(
  (select certificate_number from public.beta_testers where id='8b000000-0000-4000-8000-000000000001'),
  null::text,
  'blocked pre-launch actions do not create a certificate number'
);

-- Simulate the owner opening the release gate after public launch.
-- The surrounding transaction rolls back, so this never changes the real gate.
update public.beta_tester_certificate_release
set public_launch_live=true, updated_at=now()
where id=true;

set local role authenticated;
select set_config('request.jwt.claim.sub','8a000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"8a000000-0000-4000-8000-000000000001","role":"authenticated"}',true);

select extensions.lives_ok(
  $pgtap$select public.set_beta_tester_certificate_eligible('8b000000-0000-4000-8000-000000000001')$pgtap$,
  'an authorised owner can mark an active tester eligible after launch'
);
select extensions.ok(
  (select public.issue_beta_tester_appreciation_certificate('8b000000-0000-4000-8000-000000000001') ~ '^KZA-[A-F0-9]{20}$'),
  'the eligible tester receives one correctly formatted appreciation certificate number'
);
select extensions.throws_ok(
  $pgtap$select public.issue_beta_tester_appreciation_certificate('8b000000-0000-4000-8000-000000000001')$pgtap$,
  'P0001',
  'This tester is not eligible or an appreciation certificate has already been issued.',
  'a second issuance attempt is rejected'
);
reset role;

select extensions.is(
  (select certificate_status from public.beta_testers where id='8b000000-0000-4000-8000-000000000001'),
  'issued'::text,
  'successful issuance records the tester as issued'
);
select extensions.ok(
  (select certificate_number ~ '^KZA-[A-F0-9]{20}$' from public.beta_testers where id='8b000000-0000-4000-8000-000000000001'),
  'the issued tester record stores the generated certificate number'
);
select extensions.ok(
  (select certificate_issued_at is not null from public.beta_testers where id='8b000000-0000-4000-8000-000000000001'),
  'the issued tester record stores its issue timestamp'
);
select extensions.is(
  (select count(*) from public.beta_testers where id='8b000000-0000-4000-8000-000000000001' and certificate_status='issued'),
  1::bigint,
  'the registry contains exactly one issued record for the tester'
);

select * from extensions.finish();
rollback;
