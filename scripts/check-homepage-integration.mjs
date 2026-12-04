const base = "http://localhost:3000";
const paths = ["/", "/legacy-homepage.html", "/styles.css", "/script.js", "/assets/kaizora-logo.svg", "/assets/kaizora-logo.png", "/pricing", "/courses", "/learners", "/institutes", "/organisations"];
const results = [];
for (const path of paths) {
  const response = await fetch(base + path);
  const body = await response.text();
  results.push({ path, status: response.status, bytes: body.length });
  if (!response.ok) throw new Error("Homepage integration check failed for " + path + ": " + response.status);
  if (path === "/" && !body.includes("Learn practical AI")) throw new Error("Root rewrite did not serve the original homepage content.");
}
console.log(JSON.stringify(results));
