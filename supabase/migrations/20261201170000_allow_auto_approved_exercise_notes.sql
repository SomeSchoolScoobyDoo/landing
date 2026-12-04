drop policy if exists "Learners can submit required practical work for enrolled published lessons"
  on public.course_practical_submissions;

create policy "Learners can submit required practical work for enrolled published lessons"
  on public.course_practical_submissions
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and (
      (
        status = 'pending'
        and exists (
          select 1
          from public.course_enrollments e
          join public.course_modules m on m.course_id = e.course_id
          join public.lessons l on l.module_id = m.id
          where e.user_id = auth.uid()
            and e.course_id = course_practical_submissions.course_id
            and e.status = 'active'
            and l.id = course_practical_submissions.lesson_id
            and m.status = 'published'
            and l.status = 'published'
            and coalesce((l.content->'practical_exercise'->>'verification_required')::boolean, true)
        )
      )
      or
      (
        status = 'approved'
        and exists (
          select 1
          from public.course_enrollments e
          join public.course_modules m on m.course_id = e.course_id
          join public.lessons l on l.module_id = m.id
          where e.user_id = auth.uid()
            and e.course_id = course_practical_submissions.course_id
            and e.status = 'active'
            and l.id = course_practical_submissions.lesson_id
            and m.status = 'published'
            and l.status = 'published'
            and coalesce((l.content->'practical_exercise'->>'verification_required')::boolean, true) = false
        )
      )
    )
    and reviewed_by is null
    and reviewed_at is null
    and (
      storage_path is null
      or storage_path like auth.uid()::text || '/' || course_id::text || '/' || lesson_id::text || '/%'
    )
    and not exists (
      select 1
      from public.course_practical_submissions prior
      where prior.user_id = auth.uid()
        and prior.lesson_id = course_practical_submissions.lesson_id
        and prior.status = 'approved'
    )
  );
