-- Replace the non-English video in AI Toolkit Setup, Module 3, Lesson 3.1.
UPDATE public.lessons AS lesson
SET youtube_url = 'https://www.youtube.com/watch?v=0dSU9aCHGm4',
    updated_at = now()
FROM public.course_modules AS module
JOIN public.courses AS course ON course.id = module.course_id
WHERE lesson.module_id = module.id
  AND course.slug = 'ai-toolkit-setup'
  AND module.module_number = 3
  AND lesson.lesson_number = '3.1'
  AND lesson.title = 'Why AI Sometimes Makes Things Up';
