import { readFile } from "node:fs/promises";
process.stdout.write(await readFile("supabase/migrations/20261204160000_workspace_security_and_indexes.sql", "utf8"));
