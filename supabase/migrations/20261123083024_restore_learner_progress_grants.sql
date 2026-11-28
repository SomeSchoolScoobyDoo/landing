-- Restore the authenticated table privileges required by the learner progress
-- server action. Row access remains restricted by the active-enrolment RLS policies.
grant select, insert, update on public.lesson_progress to authenticated;
grant all on public.lesson_progress to service_role;
