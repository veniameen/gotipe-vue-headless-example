import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { servePlan } from "./serve-plan.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

function checkProject(pkg) {
  if (pkg.name !== "gotipe-vue-markdown") throw new Error("Use the extracted Markdown project.");
}

async function assets() {
  const bundle = await build({ root, base: "./", logLevel: "error", build: { write: false } });
  const result = new Map();
  for (const item of bundle.output) {
    if (item.fileName === "index.html") {
      result.set("", { type: "text/html", body: String(item.source) });
    } else if (item.fileName.endsWith(".js") || item.fileName.endsWith(".css")) {
      const type = item.fileName.endsWith(".js") ? "text/javascript" : "text/css";
      result.set(item.fileName, { type, body: item.type === "chunk" ? item.code : item.source });
    }
  }
  return result;
}

async function main() {
  checkProject(JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8")));
  await servePlan("scripts/plan.mjs", assets);
}

main().catch((error) => {
  console.error(
    error.code
      ? "Could not read the file or build the example. Check the path, UTF-8 and npm install."
      : error.message,
  );
  process.exitCode = 1;
});
