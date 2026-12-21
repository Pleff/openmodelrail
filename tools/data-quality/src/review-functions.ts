import fs from "node:fs";
import { reviewedRole } from "./function-roles.js";

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== "--write")) {
  throw new Error("Usage: npm run functions [-- --write]");
}

// Restrict writes to the two catalogs reviewed in DQ-DIGITAL.
for (const id of ["h0-maerklin", "n-minitrix"]) {
  const file = new URL("../../../data/vehicles/" + id + ".omrail.json", import.meta.url);
  const original = fs.readFileSync(file, "utf8");
  const catalog = JSON.parse(original);
  let changes = 0;
  for (const article of catalog.articles) {
    for (const unit of article.units ?? []) {
      for (const fn of unit.digital?.functions ?? []) {
        const role = reviewedRole(article.id, fn);
        if (role === fn.role) continue;
        changes++;
        console.log(article.id, "F" + fn.key, fn.label, fn.role ?? "-", "->", role);
        fn.role = role;
      }
    }
  }
  console.log(id, changes);
  if (changes && args.includes("--write")) {
    if (fs.readFileSync(file, "utf8") !== original) throw new Error("Catalog changed during review: " + id);
    fs.writeFileSync(file, JSON.stringify(catalog, null, 2) + "\n");
  }
}
