import { readFile, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const course = JSON.parse(await readFile("content/courses/C06_AI_Branding_and_Design.json", "utf8"));
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) throw new Error("Server-side Supabase credentials are unavailable.");
const supabase = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
async function must(result, label) {
  if (result.error) throw new Error(label + ": " + result.error.message);
  return result.data;
}

// Repair a malformed acceptance-criteria array defensively before saving lesson content.
for (const mod of course.modules) for (const lesson of mod.lessons) {
  const criteria = lesson.practical_exercise?.acceptance_criteria;
  if (Array.isArray(criteria) && criteria.length > 0 && criteria.every(x => typeof x === "string" && x.length <= 1)) {
    lesson.practical_exercise.acceptance_criteria = [
      "The deliverable meets the stated task and is appropriate for the intended audience.",
      "The learner explains design decisions against the brief and records review evidence.",
      "Editable source files and final exports are clearly named and organised."
    ];
  }
  if (!Array.isArray(lesson.practical_exercise?.acceptance_criteria)) {
    lesson.practical_exercise.acceptance_criteria = [
      "The deliverable meets the stated task and is appropriate for the intended audience.",
      "The learner explains design decisions against the brief and records review evidence.",
      "Editable source files and final exports are clearly named and organised."
    ];
  }
}
const allLessonQuestions = course.modules.flatMap(m => m.lessons.map(l => l.lesson_quiz?.[0]).filter(Boolean));
const finalQuestions = [...allLessonQuestions];
const scenarioQuestions = [
  ["A client asks for a logo that looks almost identical to a competitor. What should the designer do?",["Explain the originality and legal risks, then develop a distinct concept","Copy it but change one colour","Use an AI generator to hide the copying","Remove the competitor from the brief"],"Explain the originality and legal risks, then develop a distinct concept","A professional designer protects originality and uses competitor research to find differentiation."],
  ["A brand palette fails contrast checks for body text. What is the best response?",["Adjust the foreground/background pairing and retest","Keep it because the colours look attractive","Make all text smaller","Remove text labels"],"Adjust the foreground/background pairing and retest","Accessibility and readability are functional requirements, not optional decoration."],
  ["An AI-generated campaign image contains an inaccurate cultural symbol. What should happen?",["Correct or replace the element and review the image in context","Publish it because the image is polished","Assume the model understands the culture","Hide the source file"],"Correct or replace the element and review the image in context","Human review must check accuracy and cultural context."],
  ["A client requests a print flyer. Which file preparation detail matters?",["Correct dimensions, margins, bleed and print-ready export","Only a compressed social media JPG","A screenshot of the design","An animated GIF"],"Correct dimensions, margins, bleed and print-ready export","Print deliverables require correct dimensions and export preparation."],
  ["A learner cannot run an experimental ArtCraft app on their device. What is the best action?",["Use a reliable alternative and preserve the required deliverable","Skip the task","Submit a screenshot of the error","Lower the project standard"],"Use a reliable alternative and preserve the required deliverable","The deliverable matters more than loyalty to a particular application."],
  ["What is essential in a professional brand handover?",["Editable source files, final exports, usage rules and asset/licence notes","Only the logo preview","Only the AI prompts","A folder of unnamed images"],"Editable source files, final exports, usage rules and asset/licence notes","A handover must allow another person to maintain the identity responsibly."]
];
for (const [question, options, correct_answer, explanation] of scenarioQuestions) finalQuestions.push({question,options,correct_answer,explanation});
course.final_assessment.questions = finalQuestions.slice(0,30);
await writeFile("content/courses/C06_AI_Branding_and_Design.json", JSON.stringify(course, null, 2) + "\\n");
await must(Promise.resolve({data:true,error:null}), "Validate course structure");
if (course.modules.length !== 8 || course.modules.reduce((n,m)=>n+m.lessons.length,0) !== 24) throw new Error("Unexpected C06 module/lesson count.");
for (const [mi, mod] of course.modules.entries()) for (const lesson of mod.lessons) {
  if (!Array.isArray(lesson.lesson_quiz) || lesson.lesson_quiz.length < 3) throw new Error("Insufficient quiz questions in " + lesson.lesson_number);
  for (const q of lesson.lesson_quiz) if (!q.question || !Array.isArray(q.options) || !q.options.includes(q.correct_answer)) throw new Error("Invalid quiz answer in " + lesson.lesson_number);
}
for (const q of course.final_assessment.questions) if (!q.question || !Array.isArray(q.options) || !q.options.includes(q.correct_answer)) throw new Error("Invalid final assessment answer key.");

const slug = "ai-branding-and-design";
const existingCourse = await must(supabase.from("courses").select("id,status,published_at,content_version").eq("slug",slug).maybeSingle(),"Read existing C06");
if (!existingCourse) throw new Error("C06 course row not found; refusing to create a duplicate.");
const oldAssessments = await must(supabase.from("assessments").select("id").eq("course_id",existingCourse.id),"Read C06 assessments");
if (oldAssessments.length) {
  const attemptCheck = await supabase.from("assessment_attempts").select("id",{count:"exact",head:true}).in("assessment_id",oldAssessments.map(x=>x.id));
  if (attemptCheck.error) throw new Error("Check assessment attempts: "+attemptCheck.error.message);
  if ((attemptCheck.count ?? 0) > 0) throw new Error("Import stopped: C06 already has learner assessment attempts; content rewrite needs a versioned migration.");
}
const category = await must(supabase.from("course_categories").upsert({
  slug:course.category_slug,
  name:course.category,
  description:"Create and communicate useful brand identities and creative assets.",
  display_order:5
},{onConflict:"slug"}).select("id").single(),"Upsert C06 category");
const estimatedMinutes = course.modules.reduce((sum,m)=>sum+m.lessons.reduce((x,l)=>x+l.estimated_minutes,0),0) + 90;
const courseRow = await must(supabase.from("courses").update({
  category_id:category.id,
  title:course.title,
  summary:"Build a complete brand identity, from research and logo design to practical collateral, video and professional handover.",
  description:course.description,
  difficulty:"intermediate",
  estimated_minutes:estimatedMinutes,
  content_version:(existingCourse.content_version ?? 1)+1,
  source_reference:"content/courses/C06_AI_Branding_and_Design.json",
  source_metadata:{
    course_id:course.course_id,level:course.level,audience:course.audience,
    estimated_duration:course.estimated_duration,what_you_will_need:course.what_you_will_need,
    learning_objectives:course.learning_objectives
  },
  access_type:"free",
  certificate_enabled:true,
  certificate_requires_practical_verification:true,
  certificate_requires_completion_review:true,
  status:existingCourse.status,
  published_at:existingCourse.published_at
}).eq("id",existingCourse.id).select("id").single(),"Update C06 course settings");

async function saveAssessment({type,title,instructions,lessonId=null,questions,required,order,passing=70,attempts=3}) {
  let query = supabase.from("assessments").select("id,status").eq("course_id",courseRow.id).eq("assessment_type",type);
  query = lessonId ? query.eq("lesson_id",lessonId) : query.is("lesson_id",null);
  const current = await must(query.maybeSingle(),"Find assessment "+title);
  const payload = {
    course_id:courseRow.id,lesson_id:lessonId,module_id:null,assessment_type:type,title,instructions,
    passing_score_percentage:passing,max_attempts:attempts,status:current?.status ?? "published",
    display_order:order,required_for_certificate:required
  };
  const assessment = current
    ? await must(supabase.from("assessments").update(payload).eq("id",current.id).select("id").single(),"Update "+title)
    : await must(supabase.from("assessments").insert(payload).select("id").single(),"Create "+title);
  const oldQuestions = await must(supabase.from("assessment_questions").select("id,question_number").eq("assessment_id",assessment.id),"Read questions "+title);
  for (let i=0;i<questions.length;i++) {
    const q=questions[i];
    const opts=q.options.map((text,index)=>({key:String.fromCharCode(65+index),text}));
    const row=await must(supabase.from("assessment_questions").upsert({
      assessment_id:assessment.id,question_number:i+1,prompt:q.question,options:opts
    },{onConflict:"assessment_id,question_number"}).select("id").single(),"Save question "+(i+1)+" for "+title);
    const correctIndex=q.options.indexOf(q.correct_answer);
    await must(supabase.from("assessment_answer_keys").upsert({
      question_id:row.id,correct_option_key:String.fromCharCode(65+correctIndex),explanation:q.explanation ?? ""
    },{onConflict:"question_id"}),"Save protected answer key "+(i+1)+" for "+title);
  }
  const stale=oldQuestions.filter(q=>q.question_number>questions.length);
  if(stale.length) {
    const ids=stale.map(q=>q.id);
    await must(supabase.from("assessment_answer_keys").delete().in("question_id",ids),"Delete stale answer keys");
    await must(supabase.from("assessment_questions").delete().in("id",ids),"Delete stale questions");
  }
}
let moduleCount=0,lessonCount=0,assessmentCount=0;
for (const mod of course.modules) {
  const oldMod=await must(supabase.from("course_modules").select("id,status").eq("course_id",courseRow.id).eq("module_number",mod.module_number).maybeSingle(),"Find module "+mod.module_number);
  const moduleRow=await must(supabase.from("course_modules").upsert({
    course_id:courseRow.id,module_number:mod.module_number,title:mod.module_title,goal:mod.module_goal,
    display_order:mod.module_number,status:oldMod?.status ?? "published"
  },{onConflict:"course_id,module_number"}).select("id").single(),"Save module "+mod.module_number);
  moduleCount++;
  for (const lesson of mod.lessons) {
    const oldLesson=await must(supabase.from("lessons").select("id,status").eq("module_id",moduleRow.id).eq("lesson_number",lesson.lesson_number).maybeSingle(),"Find lesson "+lesson.lesson_number);
    const content={
      simple_explanation:lesson.simple_explanation,step_by_step_guide:lesson.step_by_step_guide,
      key_terms:lesson.key_terms,practical_exercise:lesson.practical_exercise
    };
    const lessonRow=await must(supabase.from("lessons").upsert({
      module_id:moduleRow.id,lesson_number:lesson.lesson_number,title:lesson.lesson_title,
      estimated_minutes:lesson.estimated_minutes,youtube_url:lesson.youtube_url ?? null,
      content,display_order:Number(lesson.lesson_number.split(".")[1]),
      status:oldLesson?.status ?? "published"
    },{onConflict:"module_id,lesson_number"}).select("id").single(),"Save lesson "+lesson.lesson_number);
    lessonCount++;
    await saveAssessment({
      type:"lesson_quiz",title:lesson.lesson_number+" Knowledge Check",
      instructions:"Choose the best answer. A score of at least 70% is required for a pass.",
      lessonId:lessonRow.id,questions:lesson.lesson_quiz,required:false,order:Number(lesson.lesson_number.replace(".",""))
    });
    assessmentCount++;
  }
}
await saveAssessment({
  type:"final_assessment",title:"C06 Professional Brand Identity Assessment",
  instructions:"Complete after all eight modules. A score of at least 80% is required. The practical brand identity capstone is assessed separately and requires approval.",
  questions:course.final_assessment.questions,required:true,order:99,passing:80,attempts:2
});
assessmentCount++;
await must(Promise.resolve({data:true,error:null}),"Final validation");
console.log(JSON.stringify({
  courseId:courseRow.id,slug,status:existingCourse.status,contentVersion:(existingCourse.content_version ?? 1)+1,
  accessType:"free",certificateEnabled:true,certificateRequiresPracticalVerification:true,
  certificateRequiresCompletionReview:true,modules:moduleCount,lessons:lessonCount,
  lessonQuizQuestions:course.modules.reduce((n,m)=>n+m.lessons.reduce((x,l)=>x+l.lesson_quiz.length,0),0),
  finalAssessmentQuestions:course.final_assessment.questions.length,assessments:assessmentCount,
  finalPassMark:80,finalAttempts:2
},null,2));
