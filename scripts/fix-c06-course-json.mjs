import fs from "node:fs";
const path = "content/courses/C06_AI_Branding_and_Design.json";
const course = JSON.parse(fs.readFileSync(path, "utf8"));
function fixQuestion(q) {
  if (Array.isArray(q.question)) {
    const [prompt, answer, ...distractors] = q.question;
    q.question = prompt;
    q.options = [answer, ...distractors];
    q.correct_answer = answer;
    q.explanation = q.explanation && typeof q.explanation === "string"
      ? q.explanation
      : "This answer best meets the objective and design principles covered in the lesson.";
  }
}
for (const module of course.modules ?? []) {
  for (const lesson of module.lessons ?? []) {
    for (const q of lesson.lesson_quiz ?? []) fixQuestion(q);
    if (lesson.practical_exercise) {
      lesson.practical_exercise.verification_required = lesson.lesson_number === "8.3";
    }
  }
}
for (const q of course.final_assessment?.questions ?? []) fixQuestion(q);
fs.writeFileSync(path, JSON.stringify(course, null, 2) + "\n");
console.log("Repaired C06 quiz schema and capstone verification flag.");
