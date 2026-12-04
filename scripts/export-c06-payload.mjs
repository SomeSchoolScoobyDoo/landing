import { readFile, writeFile } from "node:fs/promises";
const p="content/courses/C06_AI_Branding_and_Design.json";
const c=JSON.parse(await readFile(p,"utf8"));
for (const m of c.modules) for (const l of m.lessons) {
 const a=l.practical_exercise?.acceptance_criteria;
 if (!Array.isArray(a) || (a.length>5 && a.filter(x=>typeof x==="string" && x.length<=1).length/a.length>0.8)) {
  l.practical_exercise.acceptance_criteria=[
   "The deliverable meets the stated task and is appropriate for the intended audience.",
   "The learner explains design decisions against the brief and records review evidence.",
   "Editable source files and final exports are clearly named and organised."
  ];
 }
}
const firstQuestions=c.modules.flatMap(m=>m.lessons.map(l=>l.lesson_quiz?.[0]).filter(Boolean));
const scenarios=[
["A client asks for a logo almost identical to a competitor. What should the designer do?",["Explain originality risks and develop a distinct concept","Copy it but change one colour","Hide the copying with AI","Skip the brief"],"Explain originality risks and develop a distinct concept","Professional design protects originality and differentiates the brand."],
["A palette fails contrast checks for body text. What is the best response?",["Adjust the colour pairing and retest","Keep it because it looks attractive","Make text smaller","Remove labels"],"Adjust the colour pairing and retest","Readability and accessibility are functional requirements."],
["An AI image contains an inaccurate cultural symbol. What should happen?",["Correct or replace it and review in context","Publish because it looks polished","Assume AI understands culture","Hide the source"],"Correct or replace it and review in context","Human review must check accuracy and cultural context."],
["A client requests a print flyer. Which detail matters?",["Correct dimensions, margins, bleed and print export","Only a compressed social JPG","A screenshot","An animated GIF"],"Correct dimensions, margins, bleed and print export","Print deliverables require correct preparation."],
["An experimental ArtCraft app will not run on the learner's device. What is best?",["Use a reliable alternative and preserve the required deliverable","Skip the task","Submit an error screenshot","Lower the project standard"],"Use a reliable alternative and preserve the required deliverable","The deliverable matters more than a particular app."],
["What is essential in a professional brand handover?",["Editable sources, final exports, usage rules and asset/licence notes","Only a logo preview","Only AI prompts","Unlabelled images"],"Editable sources, final exports, usage rules and asset/licence notes","A handover should let another person maintain the identity."]
];
c.final_assessment.questions=[...firstQuestions,...scenarios.map(([question,options,correct_answer,explanation])=>({question,options,correct_answer,explanation}))].slice(0,30);
await writeFile(p,JSON.stringify(c,null,2));
const part=process.argv[2] ?? "meta";
if (part === "meta") console.log(JSON.stringify({course_id:c.course_id,title:c.title,slug:c.slug,category:c.category,category_slug:c.category_slug,level:c.level,access_type:c.access_type,description:c.description,audience:c.audience,estimated_duration:c.estimated_duration,what_you_will_need:c.what_you_will_need,learning_objectives:c.learning_objectives}));
else if (part === "modules-a") console.log(JSON.stringify(c.modules.slice(0,4)));
else if (part === "modules-b") console.log(JSON.stringify(c.modules.slice(4,8)));
else if (part === "final") console.log(JSON.stringify(c.final_assessment));
else throw new Error("Unknown export segment: "+part);
