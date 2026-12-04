import { readFile } from "node:fs/promises";
const paths = [
  "supabase/migrations/20261204090000_institute_organisation_workspaces.sql",
  "supabase/migrations/20261204100000_learning_pathway_assignments.sql",
  "supabase/migrations/20261204110000_learner_group_memberships.sql",
];
const migrations = {};
for (const path of paths) migrations[path] = await readFile(path, "utf8");
process.stdout.write(JSON.stringify(migrations));
