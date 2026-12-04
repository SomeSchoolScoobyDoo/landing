import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const requestedFiles = process.argv.slice(2);
if (!requestedFiles.length) throw new Error("Pass one or more course JSON filenames from content/courses.");
const allowedFiles = new Set([
  "C06_Web_Development_Fundamentals.json",
  "C10_APIs_and_Webhooks_for_Automation.json",
  "C11_AI_Automation_for_Business.json",
  "C12_Data_Literacy.json",
  "C13_AI_Branding_and_Design.json",
  "C14_AI_Powered_Content_Creation_and_Video_Production.json",
  "C15_Building_AI_Agents.json",
  "C16_RAG_and_Vector_Databases.json",
  "C17_Chatbots_and_Customer_Support_Bots.json",
  "C18_AI_for_Business_Management.json",
  "C19_AI_for_Spreadsheets_and_Finance.json",
]);
for (const file of requestedFiles) {
  if (!allowedFiles.has(file) || path.basename(file) !== file) throw new Error(`Import is not authorised for file: ${file}`);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) throw new Error("Server-side Supabase URL and service role key are required.");
const supabase = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });

async function must(result, label) {
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data;
}

function slugify(value) {
  return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function difficulty(level) {
  const value = String(level ?? "").toLowerCase();
  if (value.includes("advanced") || value.includes("expert")) return "advanced";
  if (value.includes("intermediate")) return "intermediate";
  return "beginner";
}

function normalizeExercise(exercise) {
  if (!exercise) return null;
  return {
    ...exercise,
    task_title: exercise.task_title ?? exercise.title ?? "Practical exercise",
    expected_outcome: exercise.expected_outcome ?? exercise.deliverable ?? "",
    deliverables: exercise.deliverables ?? (exercise.deliverable ? [exercise.deliverable] : []),
  };
}

function normalizeLesson(lesson) {
  return {
    simple_explanation: lesson.simple_explanation ?? lesson.instructions ?? "",
    step_by_step_guide: lesson.step_by_step_guide ?? [],
    key_terms: (lesson.key_terms ?? []).map((term) => ({
      term: term.term,
      meaning: term.meaning ?? term.definition ?? "",
    })),
    practical_exercise: normalizeExercise(lesson.practical_exercise),
    ...(lesson.learning_objectives ? { learning_objectives: lesson.learning_objectives } : {}),
    ...(lesson.instructions ? { additional_instructions: lesson.instructions } : {}),
    ...(lesson.colab_lab ? { colab_lab: lesson.colab_lab } : {}),
  };
}

async function saveAssessment({ courseId, type, title, instructions, lessonId = null, moduleId = null, questions, order, required = false }) {
  if (!Array.isArray(questions) || questions.length === 0) throw new Error(`${title} has no questions.`);
  const current = await must(
    supabase.from("assessments").select("id,status")
      .eq("course_id", courseId).eq("assessment_type", type)
      .match(lessonId ? { lesson_id: lessonId } : moduleId ? { module_id: moduleId } : { lesson_id: null, module_id: null })
      .maybeSingle(),
    `Find ${title}`,
  );
  const payload = {
    course_id: courseId,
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
    if (!question.options?.includes(question.correct_answer)) throw new Error(`Invalid answer key in ${title}, question ${index + 1}`);
    const options = question.options.map((option, optionIndex) => ({ key: String.fromCharCode(65 + optionIndex), text: option }));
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

const results = [];
for (const file of requestedFiles) {
  const course = JSON.parse(await readFile(path.join(process.cwd(), "content", "courses", file), "utf8"));
  const slug = course.slug ?? slugify(course.title);
  const existing = await must(
    supabase.from("courses").select("id,title,status,source_reference").eq("slug", slug).maybeSingle(),
    `Check existing ${course.course_id}`,
  );
  if (existing && existing.title !== course.title) throw new Error(`Slug collision for ${course.course_id}: ${existing.title}`);
  if (existing) {
    if (existing.status === "published") {
      if (!existing.source_reference) {
        await must(supabase.from("courses").update({ source_reference: `content/courses/${file}` }).eq("id", existing.id), `Attach source reference for published ${course.course_id}`);
      }
      results.push({ course_id: course.course_id, title: course.title, slug, status: "published", skipped: "Existing published course preserved; no content or learner records changed." });
      continue;
    }
    const assessmentRows = await must(supabase.from("assessments").select("id").eq("course_id", existing.id), `Read assessments for ${course.course_id}`);
    if (assessmentRows.length) {
      const attempts = await supabase.from("assessment_attempts").select("id", { count: "exact", head: true }).in("assessment_id", assessmentRows.map((row) => row.id));
      if (attempts.error) throw new Error(`Check learner attempts for ${course.course_id}: ${attempts.error.message}`);
      if ((attempts.count ?? 0) > 0) throw new Error(`${course.course_id} already has learner attempts. Existing content was not rewritten.`);
    }
  }

  const categorySlug = course.category_slug ?? slugify(course.category);
  const category = await must(
    supabase.from("course_categories").upsert({
      slug: categorySlug,
      name: course.category,
      description: `Practical learning in ${course.category.toLowerCase()}.`,
      display_order: categorySlug === "setup-courses" ? 1 : categorySlug === "ai-foundations" ? 2 : categorySlug === "ai-content-and-creativity" ? 3 : categorySlug === "automation-and-business-applications" ? 4 : categorySlug === "software-and-development" ? 5 : 6,
    }, { onConflict: "slug" }).select("id").single(),
    `Upsert category for ${course.course_id}`,
  );

  const lessonsTotalMinutes = course.modules.reduce((sum, module) =>
    sum + module.lessons.reduce((lessonSum, lesson) => lessonSum + Number(lesson.estimated_minutes ?? 0), 0), 0);
  const finalMinutes = Number(course.final_assessment?.estimated_minutes ?? 0);
  const certificateBearing = course.certificate_type === "certificate";
  const courseRow = existing
    ? await must(supabase.from("courses").update({
        source_reference: `content/courses/${file}`,
        source_metadata: {
          course_id: course.course_id, level: course.level, audience: course.audience ?? "",
          estimated_duration: course.estimated_duration ?? "", what_you_will_need: course.what_you_will_need,
          learning_objectives: course.learning_objectives ?? [],
        },
      }).eq("id", existing.id).select("id").single(), `Attach source reference for ${course.course_id}`)
    : await must(supabase.from("courses").insert({
        category_id: category.id,
        slug,
        title: course.title,
        summary: course.description.slice(0, 220),
        description: course.description,
        difficulty: difficulty(course.level),
        estimated_minutes: lessonsTotalMinutes + finalMinutes,
        status: "draft",
        display_order: 20 + Number(String(course.course_id).replace(/\D/g, "") || 0),
        source_reference: `content/courses/${file}`,
        source_metadata: {
          course_id: course.course_id, level: course.level, audience: course.audience ?? "",
          estimated_duration: course.estimated_duration ?? "", what_you_will_need: course.what_you_will_need,
          learning_objectives: course.learning_objectives ?? [],
        },
        access_type: course.access_type === "paid" ? "paid" : "free",
        certificate_enabled: certificateBearing,
        certificate_requires_practical_verification: certificateBearing,
        certificate_requires_completion_review: false,
      }).select("id").single(), `Create draft course ${course.course_id}`);

  let moduleCount = 0;
  let lessonCount = 0;
  let assessmentCount = 0;
  for (const courseModule of course.modules) {
    const moduleNumber = courseModule.module_number;
    const moduleRow = await must(supabase.from("course_modules").upsert({
      course_id: courseRow.id,
      module_number: moduleNumber,
      title: courseModule.module_title ?? courseModule.title,
      goal: courseModule.module_goal ?? courseModule.description ?? "",
      display_order: moduleNumber,
      status: "draft",
    }, { onConflict: "course_id,module_number" }).select("id").single(), `Save ${course.course_id} module ${moduleNumber}`);
    moduleCount += 1;

    for (const lesson of courseModule.lessons) {
      const lessonRow = await must(supabase.from("lessons").upsert({
        module_id: moduleRow.id,
        lesson_number: lesson.lesson_number,
        title: lesson.lesson_title ?? lesson.title,
        estimated_minutes: Number(lesson.estimated_minutes ?? 20),
        youtube_url: lesson.youtube_url ?? null,
        content: normalizeLesson(lesson),
        display_order: Number(lesson.lesson_number.split(".")[1]),
        status: "draft",
      }, { onConflict: "module_id,lesson_number" }).select("id").single(), `Save ${course.course_id} lesson ${lesson.lesson_number}`);
      lessonCount += 1;
      await saveAssessment({
        courseId: courseRow.id,
        type: "lesson_quiz",
        title: `${lesson.lesson_number} Knowledge Check`,
        instructions: "Choose the best answer for each question. You need at least 70% to pass.",
        lessonId: lessonRow.id,
        questions: lesson.lesson_quiz,
        order: Number(lesson.lesson_number.replace(".", "")),
      });
      assessmentCount += 1;
    }

    const moduleQuestions = courseModule.module_quiz?.questions ?? courseModule.module_assessment?.questions ?? courseModule.assessment?.questions;
    if (moduleQuestions?.length) {
      await saveAssessment({
        courseId: courseRow.id,
        type: "module_quiz",
        title: `${courseModule.module_title ?? courseModule.title} Module Assessment`,
        instructions: "Apply the ideas from this module. You need at least 70% to pass.",
        moduleId: moduleRow.id,
        questions: moduleQuestions,
        order: moduleNumber,
        required: certificateBearing,
      });
      assessmentCount += 1;
    }
  }

  await saveAssessment({
    courseId: courseRow.id,
    type: "final_assessment",
    title: `${course.course_id} Final Assessment`,
    instructions: course.final_assessment.instructions ?? "Complete this assessment after finishing the course. You need at least 70% to pass.",
    questions: course.final_assessment.questions,
    order: 99,
    required: certificateBearing,
  });
  assessmentCount += 1;
  results.push({ course_id: course.course_id, title: course.title, slug, status: existing?.status ?? "draft", modules: moduleCount, lessons: lessonCount, assessments: assessmentCount, lesson_minutes: lessonsTotalMinutes, source: file });
}

console.log(JSON.stringify({ imported: results, note: "New courses and content remain draft. Existing course publication, pricing, certificate settings, enrolments and learner attempts are not changed." }, null, 2));
