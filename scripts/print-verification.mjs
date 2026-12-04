import { readFile } from "node:fs/promises";
process.stdout.write(await readFile("supabase/migrations/20261204130000_organization_verification_workflow.sql", "utf8"));
