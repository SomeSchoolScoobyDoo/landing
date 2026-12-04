create table if not exists public.course_qa_reviews (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  course_code text not null,
  level text not null check (level in ('Entry','Intermediate','Advanced')),
  course_type text not null check (course_type in ('Free','Paid','Certificate-bearing')),
  review_date date not null default current_date,
  checklist jsonb not null default '{}'::jsonb,
  outstanding_issues text not null default '',
  changes_made text not null default '',
  validation_results text not null default '',
  final_status text not null check (final_status in ('Passed','Passed with minor issues','Needs revision','Blocked')),
  approved_for_next_course boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists course_qa_reviews_course_date_idx
  on public.course_qa_reviews(course_id, review_date desc, created_at desc);
create index if not exists course_qa_reviews_status_idx
  on public.course_qa_reviews(final_status, review_date desc);

alter table public.course_qa_reviews enable row level security;
revoke all on public.course_qa_reviews from anon, authenticated;
grant all on public.course_qa_reviews to service_role;
