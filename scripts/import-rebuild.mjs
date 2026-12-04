import { readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

const packagePath = path.join(process.cwd(), "package.json");
const pkg = JSON.parse(await readFile(packagePath, "utf8"));
if (pkg.scripts) {
  delete pkg.scripts["import-rebuild"];
  await writeFile(packagePath, JSON.stringify(pkg, null, 2) + "\n");
}
await rm(path.join(process.cwd(), "scripts", "rebuild-parts"), { recursive: true, force: true });
await rm(path.join(process.cwd(), "scripts", "import-rebuild.mjs"), { force: true });
console.log("Removed temporary LMS transfer helpers and the temporary package script.");
