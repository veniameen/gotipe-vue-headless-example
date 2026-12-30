import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { deflateSync, inflateSync } from "node:zlib";

// A Vue Playground share link contains the entire project, including the import map.
// Keep it limited to the public component and the browser exports of locked packages.
const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");
const { dependencies } = JSON.parse(await read("package.json"));
const imports = {};
for (const pkg of ["@gotipe/core", "@gotipe/markdown", "@gotipe/vue"]) {
  const { version, exports } = JSON.parse(await read("node_modules/" + pkg + "/package.json"));
  assert.equal(version, dependencies[pkg]);
  const paths = pkg === "@gotipe/core" ? [".", "./presets", "./extensions"] : ["."];
  for (const path of paths) {
    const entry = exports[path].import;
    assert.match(entry, /^\.\/dist\/[\w/.-]+\.js$/);
    imports[pkg + path.slice(1)] = "https://cdn.jsdelivr.net/npm/" + pkg + "@" + version + entry.slice(1);
  }
}
const project = {
  "App.vue": await read("src/playground/App.vue"),
  "import-map.json": JSON.stringify({ imports }),
};

if (process.argv.includes("--print")) {
  const hash = deflateSync(JSON.stringify(project), { level: 9 }).toString("base64");
  console.log("https://play.vuejs.org/#" + hash);
} else {
  // Check the actual decoded files. Different zlib versions can compress them differently.
  const links = [...(await read("README.md")).matchAll(/\]\(https:\/\/play\.vuejs\.org\/#([a-zA-Z0-9+/=]+)\)/g)];
  assert.equal(links.length, 1);
  const json = inflateSync(Buffer.from(links[0][1], "base64"), { maxOutputLength: 16_384 });
  assert.deepEqual(JSON.parse(json.toString("utf8")), project, "Refresh the link with node scripts/vue-playground.mjs --print");
}
