import { readFile } from "node:fs/promises";
import { servePlan } from "./scripts/serve-plan.mjs";

// The archive puts this entry point at its root, beside a fixed production build.
async function assets() {
  const files = new Map();
  for (const [name, type] of [
    ["index.html", "text/html"],
    ["assets/editor.js", "text/javascript"],
    ["assets/editor.css", "text/css"],
  ]) {
    const body = await readFile(new URL(`./preview/${name}`, import.meta.url), "utf8");
    files.set(name === "index.html" ? "" : name, { type, body });
  }
  return files;
}

servePlan("preview.mjs", assets).catch((error) => {
  console.error(error.code
    ? "Could not read the file or preview. Check the path, UTF-8 and extracted ZIP."
    : error.message);
  process.exitCode = 1;
});
