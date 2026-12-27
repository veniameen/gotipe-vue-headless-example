import { readFileSync } from "node:fs";
import { join } from "node:path";

// Browser runtime modules and Vite's inline modulepreload polyfill.
const packages = [
  "@gotipe/core", "@gotipe/markdown", "@gotipe/vue",
  "vue", "@vue/shared", "@vue/reactivity", "@vue/runtime-core", "@vue/runtime-dom",
  "vite",
];

export function previewNotices(root) {
  const sections = [];
  for (const name of packages) {
    const read = (file) => readFileSync(join(root, "node_modules", name, file), "utf8");
    const pkg = JSON.parse(read("package.json"));
    if (pkg.name !== name || !pkg.version || pkg.license !== "MIT") {
      throw new Error(`Review the preview license for ${name}.`);
    }
    const license = name === "vite"
      ? read("LICENSE.md").split("# Licenses of bundled dependencies")[0]
      : read("LICENSE");
    if (!license.includes("Permission is hereby granted")) {
      throw new Error(`Missing MIT notice for ${name}.`);
    }
    sections.push(`${name}@${pkg.version}\n\n${license.trimEnd()}`);
    if (name === "@gotipe/markdown") {
      const file = "licenses/named-entities-Python-LICENSE.txt";
      sections.push(read("THIRD_PARTY_NOTICES.md").trimEnd(), `${file}\n\n${read(file).trimEnd()}`);
    }
  }
  return sections.join("\n\n") + "\n";
}
