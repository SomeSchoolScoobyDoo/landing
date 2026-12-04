import { readFile } from "node:fs/promises";
import path from "node:path";

const file = process.argv[2];
const allowed = new Set([
  "C13_AI_Branding_and_Design.json",
  "C14_AI_Powered_Content_Creation_and_Video_Production.json",
  "C15_Building_AI_Agents.json",
  "C16_RAG_and_Vector_Databases.json",
  "C17_Chatbots_and_Customer_Support_Bots.json",
  "C18_AI_for_Business_Management.json",
]);
if (!allowed.has(file) || path.basename(file) !== file) throw new Error("Course file is not in the approved export list.");
const value = JSON.parse(await readFile(path.join(process.cwd(), "content", "courses", file), "utf8"));
console.log("COURSE_JSON_BEGIN");
console.log(JSON.stringify(value));
console.log("COURSE_JSON_END");