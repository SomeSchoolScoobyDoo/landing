drop policy if exists "Learners upload their own practical evidence" on storage.objects;

create policy "Learners upload their own enrolled practical evidence"
on storage.objects
for insert to authenticated
with check (
  bucket_id='course-practical-submissions'
  and (storage.foldername(name))[1]=auth.uid()::text
  and split_part(name,'/',2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  and split_part(name,'/',3) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  and exists (
    select 1
    from public.course_enrollments e
    join public.course_modules m on m.course_id=e.course_id
    join public.lessons l on l.module_id=m.id
    where e.user_id=auth.uid()
      and e.course_id=split_part(name,'/',2)::uuid
      and l.id=split_part(name,'/',3)::uuid
      and e.status='active'
      and m.status='published'
      and l.status='published'
      and coalesce((l.content->'practical_exercise'->>'verification_required')::boolean,true)
  )
);