import { readFileSync } from "fs";
import { resolve } from "path";
import { fileURLToPath } from "url";

const dir = resolve(fileURLToPath(import.meta.url), "..");
const files = [
  "src/pages/home/index.vue",
  "src/pages/quiz/index.vue",
  "src/pages/result/index.vue",
];

let allOk = true;
for (const file of files) {
  const fullPath = resolve(dir, file);
  let content;
  try { content = readFileSync(fullPath, "utf8"); }
  catch { console.log("SKIP " + file); continue; }

  const err = [];
  const b = (content.match(/{/g)||[]).length === (content.match(/}/g)||[]).length ? 1 : 0;
  const p = (content.match(/\(/g)||[]).length === (content.match(/\)/g)||[]).length ? 1 : 0;
  const d = !/}\s*else\s*{\s*}\s*else\s*{/.test(content) ? 1 : 0;
  const t = (content.match(/<template>/g)||[]).length === (content.match(/<\/template>/g)||[]).length ? 1 : 0;

  if (!b) err.push("braces");
  if (!p) err.push("parens");
  if (!d) err.push("dup-else");
  if (!t) err.push("template");

  console.log((err.length ? "NG" : "OK") + " " + file + (err.length ? ": " + err.join(", ") : ""));
  if (err.length) allOk = false;
}
console.log(allOk ? "All passed!" : "Issues found!");
