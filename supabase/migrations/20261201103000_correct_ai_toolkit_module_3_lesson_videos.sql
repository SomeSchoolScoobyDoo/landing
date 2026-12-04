UPDATE public.lessons AS l
SET youtube_url = CASE l.lesson_number
  WHEN '3.1' THEN 'https://www.youtube.com/watch?v=cfqtFvWOfg0'
  WHEN '3.3' THEN 'https://www.youtube.com/watch?v=7yPlFwD8iwo'
END,
updated_at = now()
FROM public.course_modules AS m
JOIN public.courses AS c ON c.id = m.course_id
WHERE l.module_id = m.id
  AND c.slug = 'ai-toolkit-setup'
  AND m.module_number = 3
  AND (
    (l.lesson_number = '3.1' AND l.title = 'Why AI Sometimes Makes Things Up')
    OR
    (l.lesson_number = '3.3' AND l.title = 'Protecting Your Privacy and Your Accounts')
  );
