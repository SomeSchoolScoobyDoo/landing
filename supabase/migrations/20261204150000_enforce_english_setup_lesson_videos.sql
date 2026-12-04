-- Keep setup-course lesson videos English-only in the development catalogue.
-- This corrects a previously selected non-English privacy tutorial and removes
-- a non-English Git installation tutorial. No lesson content or progress is changed.

begin;

update public.lessons l
set youtube_url = 'https://www.youtube.com/watch?v=dfAZbuAQxi8'
from public.course_modules m
join public.courses c on c.id = m.course_id
where l.module_id = m.id
  and c.slug = 'ai-toolkit-setup'
  and l.lesson_number = '3.3';

update public.lessons l
set youtube_url = null
from public.course_modules m
join public.courses c on c.id = m.course_id
where l.module_id = m.id
  and c.slug = 'developer-environment-setup'
  and l.lesson_number = '4.1';

commit;
