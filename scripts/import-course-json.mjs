import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const filePath = path.join(process.cwd(), "content", "courses", "C08_Workflow_and_Business_Process_Automation.json");
const course = JSON.parse(await readFile(filePath, "utf8"));
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) throw new Error("Server-side Supabase URL and service role key are required.");
const supabase = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });

async function must(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

const existingCourse = await must(
  supabase.from("courses").select("id,status,published_at").eq("slug", "workflow-and-business-process-automation").maybeSingle(),
  "Read existing C08 course",
);
if (existingCourse) {
  const existingAssessments = await must(
    supabase.from("assessments").select("id").eq("course_id", existingCourse.id),
    "Read existing C08 assessments",
  );
  if (existingAssessments.length > 0) {
    const attemptCheck = await supabase
      .from("assessment_attempts")
      .select("id", { count: "exact", head: true })
      .in("assessment_id", existingAssessments.map((row) => row.id));
    if (attemptCheck.error) throw new Error(`Check existing C08 attempts: ${attemptCheck.error.message}`);
    if ((attemptCheck.count ?? 0) > 0) {
      throw new Error("C08 import stopped because learners have already attempted an assessment. Do not rewrite questions after attempts exist.");
    }
  }
}

const category = await must(
  supabase.from("course_categories").upsert({
    slug: "automation-and-business-applications",
    name: course.category,
    description: "Connect tools and improve the way work gets done.",
    display_order: 4,
  }, { onConflict: "slug" }).select("id").single(),
  "Upsert C08 category",
);

const courseRow = await must(
  supabase.from("courses").upsert({
    category_id: category.id,
    slug: "workflow-and-business-process-automation",
    title: course.title,
    summary: "Map business processes and build reliable automations that reduce repetitive work.",
    description: course.description,
    difficulty: "intermediate",
    estimated_minutes: course.modules.reduce((total, item) => total + item.lessons.reduce((sum, lesson) => sum + lesson.estimated_minutes, 0), 0) + (course.final_assessment?.estimated_minutes ?? 0),
    status: existingCourse?.status ?? "draft",
    display_order: 1,
    source_reference: "content/courses/C08_Workflow_and_Business_Process_Automation.json",
    source_metadata: {
      course_id: course.course_id,
      level: course.level,
      audience: course.audience,
      estimated_duration: course.estimated_duration,
      what_you_will_need: course.what_you_will_need,
      learning_objectives: course.learning_objectives,
    },
    published_at: existingCourse?.published_at ?? null,
    access_type: "paid",
    certificate_enabled: true,
    certificate_requires_practical_verification: true,
    certificate_requires_completion_review: false,
  }, { onConflict: "slug" }).select("id").single(),
  "Upsert C08 course",
);

async function saveAssessment({ type, title, instructions, lessonId = null, moduleId = null, questions, required, order }) {
  let query = supabase.from("assessments").select("id,status").eq("course_id", courseRow.id).eq("assessment_type", type);
  if (lessonId) query = query.eq("lesson_id", lessonId);
  if (moduleId) query = query.eq("module_id", moduleId);
  const current = await must(query.maybeSingle(), `Find ${title}`);
  const payload = {
    course_id: courseRow.id,
    lesson_id: lessonId,
    module_id: moduleId,
    assessment_type: type,
    title,
    instructions,
    passing_score_percentage: 70,
    max_attempts: 3,
    status: current?.status ?? "draft",
    display_order: order,
    required_for_certificate: required,
  };
  const assessment = current
    ? await must(supabase.from("assessments").update(payload).eq("id", current.id).select("id").single(), `Update ${title}`)
    : await must(supabase.from("assessments").insert(payload).select("id").single(), `Create ${title}`);

  for (let index = 0; index < questions.length; index += 1) {
    const question = questions[index];
    const options = question.options.map((option, optionIndex) => ({
      key: String.fromCharCode(65 + optionIndex),
      text: option,
    }));
    const questionRow = await must(
      supabase.from("assessment_questions").upsert({
        assessment_id: assessment.id,
        question_number: index + 1,
        prompt: question.question,
        options,
      }, { onConflict: "assessment_id,question_number" }).select("id").single(),
      `Save question ${index + 1} for ${title}`,
    );
    const correctIndex = question.options.indexOf(question.correct_answer);
    if (correctIndex < 0) throw new Error(`Invalid answer key in ${title}, question ${index + 1}`);
    await must(
      supabase.from("assessment_answer_keys").upsert({
        question_id: questionRow.id,
        correct_option_key: String.fromCharCode(65 + correctIndex),
        explanation: question.explanation,
      }, { onConflict: "question_id" }),
      `Save protected answer key for ${title}, question ${index + 1}`,
    );
  }
}

let moduleCount = 0;
let lessonCount = 0;
let assessmentCount = 0;
for (const courseModule of course.modules) {
  const existingModule = await must(
    supabase.from("course_modules").select("id,status")
      .eq("course_id", courseRow.id)
      .eq("module_number", courseModule.module_number)
      .maybeSingle(),
    `Read module ${courseModule.module_number}`,
  );
  const moduleRow = await must(
    supabase.from("course_modules").upsert({
      course_id: courseRow.id,
      module_number: courseModule.module_number,
      title: courseModule.module_title,
      goal: courseModule.module_goal,
      display_order: courseModule.module_number,
      status: existingModule?.status ?? "draft",
    }, { onConflict: "course_id,module_number" }).select("id").single(),
    `Save module ${courseModule.module_number}`,
  );
  moduleCount += 1;
  for (const lesson of courseModule.lessons) {
    const existingLesson = await must(
      supabase.from("lessons").select("id,status")
        .eq("module_id", moduleRow.id)
        .eq("lesson_number", lesson.lesson_number)
        .maybeSingle(),
      `Read lesson ${lesson.lesson_number}`,
    );
    const content = {
      simple_explanation: lesson.simple_explanation,
      step_by_step_guide: lesson.step_by_step_guide,
      key_terms: lesson.key_terms,
      practical_exercise: lesson.practical_exercise,
    };
    if (lesson.colab_lab) content.colab_lab = lesson.colab_lab;
    if (lesson.lesson_number === "8.2") content.practical_exercise.verification_required = true;
    const lessonRow = await must(
      supabase.from("lessons").upsert({
        module_id: moduleRow.id,
        lesson_number: lesson.lesson_number,
        title: lesson.lesson_title,
        estimated_minutes: lesson.estimated_minutes,
        youtube_url: lesson.youtube_url ?? null,
        content,
        display_order: Number(lesson.lesson_number.split(".")[1]),
        status: existingLesson?.status ?? "draft",
      }, { onConflict: "module_id,lesson_number" }).select("id").single(),
      `Save lesson ${lesson.lesson_number}`,
    );
    lessonCount += 1;
    await saveAssessment({
      type: "lesson_quiz",
      title: `${lesson.lesson_number} Knowledge Check`,
      instructions: "Choose the best answer for each question. You need at least 70% to pass.",
      lessonId: lessonRow.id,
      questions: lesson.lesson_quiz,
      required: false,
      order: Number(lesson.lesson_number.replace(".", "")),
    });
    assessmentCount += 1;
  }
  if (courseModule.module_quiz?.questions) {
    await saveAssessment({
      type: "module_quiz",
      title: `${courseModule.module_title} Module Quiz`,
      instructions: "Check your understanding of this module. You need at least 70% to pass.",
      moduleId: moduleRow.id,
      questions: courseModule.module_quiz.questions,
      required: true,
      order: courseModule.module_number,
    });
    assessmentCount += 1;
  }
}
await saveAssessment({
  type: "final_assessment",
  title: "C08 Final Assessment",
  instructions: "Complete this assessment after finishing all eight modules. You need at least 70% to pass.",
  questions: course.final_assessment.questions,
  required: true,
  order: 99,
});
assessmentCount += 1;
console.log(JSON.stringify({
  courseId: courseRow.id,
  slug: "workflow-and-business-process-automation",
  status: existingCourse?.status ?? "draft",
  modules: moduleCount,
  lessons: lessonCount,
  assessments: assessmentCount,
  certificateEnabled: true,
  accessType: "paid",
  note: "All course content remains in draft until an authorised publishing review is completed.",
}, null, 2));