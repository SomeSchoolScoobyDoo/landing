import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const file = path.join(process.cwd(), "content", "courses", "C08_Workflow_and_Business_Process_Automation.json");
const course = JSON.parse(await readFile(file, "utf8"));

function cleanDashes(value) {
  if (typeof value === "string") return value.replace(/[\u2013\u2014]/g, "-");
  if (Array.isArray(value)) return value.map(cleanDashes);
  if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) value[key] = cleanDashes(item);
  }
  return value;
}
cleanDashes(course);

function normalizeQuestions(questions) {
  for (const question of questions ?? []) {
    if (typeof question.correct_answer === "string" && /^[A-D]$/.test(question.correct_answer)) {
      const index = question.correct_answer.charCodeAt(0) - 65;
      question.correct_answer = question.options[index];
    }
  }
}

for (const courseModule of course.modules ?? []) {
  for (const lesson of courseModule.lessons ?? []) {
    if (Array.isArray(lesson.lesson_quiz?.questions)) lesson.lesson_quiz = lesson.lesson_quiz.questions;
    normalizeQuestions(lesson.lesson_quiz);
    lesson.estimated_minutes = 60;
    lesson.practical_exercise.verification_required = lesson.lesson_number === "8.2";
  }
  normalizeQuestions(courseModule.module_quiz?.questions);
}
normalizeQuestions(course.final_assessment?.questions);

const orderedCourse = { what_you_will_need: course.what_you_will_need, ...course };
await writeFile(file, JSON.stringify(orderedCourse, null, 2) + "\n", "utf8");
console.log("Normalised lesson quiz arrays and answer text for C08.");
