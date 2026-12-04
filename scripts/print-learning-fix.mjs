import { readFile } from "node:fs/promises";
process.stdout.write(await readFile("supabase/migrations/20261204140000_reactivate_assigned_learning.sql", "utf8"));
