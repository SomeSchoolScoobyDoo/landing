"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPublicCoursePreview } from "@/lib/courses/catalogue";
import { getLessonActivities } from "@/lib/courses/activities";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function markLessonCompleteAction(data: FormData) {
  const lessonId = String(data.get("lessonId") ?? "").trim();
  const courseSlug = String(data.get("courseSlug") ?? "");

  if (!UUID_PATTERN.test(lessonId) || !/^[a-z0-9-]{1,120}$/.test(courseSlug)) {
    throw new Error("Invalid lesson progress request.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  // Verify that the supplied lesson ID belongs to this published course.
  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("id, course_modules!inner(courses!inner(slug))")
    .eq("id", lessonId)
    .eq("course_modules.courses.slug", courseSlug)
    .maybeSingle();

  if (lessonError || !lesson) {
    throw new Error("This lesson could not be verified. Refresh the page and try again.");
  }

  const { error } = await supabase.from("lesson_progress").upsert(
    { user_id: auth.user.id, lesson_id: lesson.id, completed_at: new Date().toISOString() },
    { onConflict: "user_id,lesson_id" },
  );

  if (error) throw new Error("Your lesson progress could not be saved. Please try again.");

  revalidatePath("/learn/" + courseSlug + "/" + lessonId);
  revalidatePath("/dashboard");
  revalidatePath("/badges");
  redirect("/learn/" + courseSlug + "/" + lessonId + "?completed=1");
}


export async function markActivityCompleteAction(data: FormData) {
  const lessonId = String(data.get("lessonId") ?? "").trim();
  const courseSlug = String(data.get("courseSlug") ?? "");
  const activityKey = String(data.get("activityKey") ?? "");
  if (!UUID_PATTERN.test(lessonId) || !/^[a-z0-9-]{1,120}$/.test(courseSlug) || !/^[a-z0-9-]{1,80}$/.test(activityKey)) {
    throw new Error("Invalid activity progress request.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { data: lesson, error: lessonError } = await supabase
    .from("lessons")
    .select("id, content, youtube_url, course_modules!inner(courses!inner(slug))")
    .eq("id", lessonId)
    .eq("course_modules.courses.slug", courseSlug)
    .maybeSingle();
  if (lessonError || !lesson) throw new Error("This activity could not be verified.");

  const [{ count: resourceCount }, { data: quiz }] = await Promise.all([
    supabase.from("lesson_resources").select("id", { count: "exact", head: true }).eq("lesson_id", lessonId),
    supabase.from("assessments").select("id").eq("lesson_id", lessonId).eq("assessment_type", "lesson_quiz").eq("status", "published").maybeSingle(),
  ]);
  const activities = getLessonActivities({
    content: lesson.content as Record<string, unknown> | null,
    youtube_url: lesson.youtube_url,
    hasResources: (resourceCount ?? 0) > 0,
    hasQuiz: Boolean(quiz),
  });
  const activity = activities.find((item) => item.key === activityKey);
  if (!activity || activityKey === "quiz") throw new Error("This activity cannot be marked complete this way.");

  const { error } = await supabase.from("lesson_activity_progress").upsert(
    { user_id: auth.user.id, lesson_id: lessonId, activity_key: activityKey, completed_at: new Date().toISOString() },
    { onConflict: "user_id,lesson_id,activity_key" },
  );
  if (error) throw new Error("Your activity progress could not be saved. Please try again.");
  revalidatePath("/learn/" + courseSlug + "/" + lessonId);
  redirect("/learn/" + courseSlug + "/" + lessonId + "?activity=" + activityKey + "&completed=1");
}

export async function submitAssessmentAction(data: FormData) {
  const assessmentId = String(data.get("assessmentId") ?? "");
  const lessonId = String(data.get("lessonId") ?? "");
  const returnToLessonId = String(data.get("returnToLessonId") ?? "");
  const courseSlug = String(data.get("courseSlug") ?? "");
  const rawAnswers = String(data.get("answers") ?? "");

  if (
    !UUID_PATTERN.test(assessmentId) ||
    (lessonId.length > 0 && !UUID_PATTERN.test(lessonId)) ||
    (returnToLessonId.length > 0 && !UUID_PATTERN.test(returnToLessonId)) ||
    !/^[a-z0-9-]{1,120}$/.test(courseSlug) ||
    rawAnswers.length > 50000
  ) {
    throw new Error("Invalid assessment submission.");
  }

  let answers: unknown;
  try {
    answers = JSON.parse(rawAnswers);
  } catch {
    throw new Error("Your answers could not be read. Please try again.");
  }

  if (
    !Array.isArray(answers) ||
    answers.length < 1 ||
    answers.length > 100 ||
    answers.some((answer) =>
      !answer ||
      typeof answer !== "object" ||
      !UUID_PATTERN.test(String(answer.question_id ?? "")) ||
      typeof answer.selected_option_key !== "string" ||
      answer.selected_option_key.length < 1 ||
      answer.selected_option_key.length > 20
    )
  ) {
    throw new Error("Please answer every question using a valid option.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { data: assessment, error: assessmentError } = await supabase
    .from("assessments")
    .select("id, lesson_id, module_id, assessment_type, courses!inner(slug)")
    .eq("id", assessmentId)
    .eq("courses.slug", courseSlug)
    .eq("status", "published")
    .maybeSingle();

  if (assessmentError || !assessment) {
    throw new Error("This assessment could not be verified.");
  }

  if (lessonId) {
    if (assessment.assessment_type !== "lesson_quiz" || assessment.lesson_id !== lessonId) {
      throw new Error("This quiz does not belong to the selected lesson.");
    }
  } else if (!["module_quiz", "final_assessment"].includes(assessment.assessment_type)) {
    throw new Error("This assessment requires a lesson context.");
  }

  if (returnToLessonId && !lessonId) {
    const { data: returnLesson, error: returnLessonError } = await supabase
      .from("lessons")
      .select("id, course_modules!inner(courses!inner(slug))")
      .eq("id", returnToLessonId)
      .eq("course_modules.courses.slug", courseSlug)
      .eq("status", "published")
      .maybeSingle();
    if (returnLessonError || !returnLesson || assessment.assessment_type !== "final_assessment") {
      throw new Error("The course completion destination could not be verified.");
    }
  }

  const { data: submission, error } = await supabase.rpc("submit_assessment", {
    p_assessment_id: assessmentId,
    p_answers: answers,
  });

  if (error) {
    if (error.message.includes("Maximum assessment attempts reached")) {
      throw new Error("You have used all available attempts for this quiz.");
    }
    throw new Error("Your quiz could not be submitted. Check your answers and try again.");
  }

  if (lessonId && Array.isArray(submission) && submission[0]?.passed) {
    await supabase.from("lesson_activity_progress").upsert(
      { user_id: auth.user.id, lesson_id: lessonId, activity_key: "quiz", completed_at: new Date().toISOString() },
      { onConflict: "user_id,lesson_id,activity_key" },
    );
  }
  if (returnToLessonId && Array.isArray(submission) && submission[0]?.passed) {
    await supabase.from("lesson_activity_progress").upsert(
      { user_id: auth.user.id, lesson_id: returnToLessonId, activity_key: "final-assessment", completed_at: new Date().toISOString() },
      { onConflict: "user_id,lesson_id,activity_key" },
    );
  }
  revalidatePath("/courses/" + courseSlug);
  revalidatePath("/dashboard");
  if (returnToLessonId) {
    revalidatePath("/learn/" + courseSlug + "/" + returnToLessonId);
    redirect("/learn/" + courseSlug + "/" + returnToLessonId + "?activity=final-assessment&quiz=submitted");
  }
  if (lessonId) {
    revalidatePath("/learn/" + courseSlug + "/" + lessonId);
    redirect("/learn/" + courseSlug + "/" + lessonId + "?activity=quiz&quiz=submitted");
  }
  redirect("/courses/" + courseSlug + "?assessment=submitted");
}


export async function enrollInCourseAction(data: FormData) {
  const courseSlug = String(data.get("courseSlug") ?? "");
  if (!/^[a-z0-9-]{1,120}$/.test(courseSlug)) {
    throw new Error("Invalid course enrolment request.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id, slug")
    .eq("slug", courseSlug)
    .eq("status", "published")
    .maybeSingle();

  if (courseError || !course) {
    throw new Error("This course is not currently available for enrolment.");
  }

  // Enforce the same readiness rule on the server, even if someone submits
  // an enrolment request directly without using the course page.
  const coursePreview = await getPublicCoursePreview(courseSlug);
  if (coursePreview.length === 0) {
    throw new Error("This course is still being prepared. Enrolment will open once its published lessons are available.");
  }

  const { error } = await supabase.rpc("manage_course_enrollment", {
    p_course_slug: courseSlug,
    p_action: "enrol",
  });

  if (error) throw new Error("Your course enrolment could not be saved. Please try again.");

  revalidatePath("/dashboard");
  redirect("/dashboard?enrolment=enrolled");
}

export async function withdrawFromCourseAction(data: FormData) {
  const courseSlug = String(data.get("courseSlug") ?? "");
  if (!/^[a-z0-9-]{1,120}$/.test(courseSlug)) {
    throw new Error("Invalid course withdrawal request.");
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const { error } = await supabase.rpc("manage_course_enrollment", {
    p_course_slug: courseSlug,
    p_action: "withdraw",
  });

  if (error) throw new Error("Your enrolment could not be withdrawn. Please refresh and try again.");

  revalidatePath("/dashboard");
  revalidatePath("/courses/" + courseSlug);
  redirect("/dashboard?enrolment=withdrawn");
}
