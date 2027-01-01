import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");
const files = JSON.parse(await readFile(new URL("../dist/stackblitz/files.json", import.meta.url), "utf8"));
const page = "https://veniameen.github.io/gotipe-vue-headless-example/";
const preview = "https://gotipe.com/brand/social-preview.png";

assert.equal(html.match(/<h1>/g)?.length, 1);
assert.match(html, /<header>[\s\S]*@mousedown\.prevent[\s\S]*<\/header>\s*<div id="app"><\/div>/);
const fallback = html.match(/<noscript>([\s\S]+?)<\/noscript>/)?.[1];
assert.ok(fallback?.includes('href="https://github.com/veniameen/gotipe-vue-headless-example"'));
assert.doesNotMatch(files["src/App.vue"], /<(?:main|header|footer|h1)>/);

const footer = html.match(/<footer>([\s\S]+?)<\/footer>/)?.[1];
assert.ok(footer?.includes("AI assistance") && footer.includes("MIT-licensed GoTipe core and Vue adapter"));
const links = [...footer.matchAll(/href="([^"]+)"/g)].map(([, href]) => href.replaceAll("&amp;", "&"));
assert.deepEqual(links, [
  "https://gotipe.com/docs/frameworks/vue/?utm_source=github_pages&utm_medium=referral&utm_campaign=vue_toolbar_selection",
  "https://github.com/veniameen/gotipe/blob/main/docs-site/resources/licensing.md",
  "https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml",
  "https://github.com/veniameen/gotipe/issues/new?template=example_result.yml&title=Vue%20toolbar%20selection%20and%20Undo",
]);
assert.ok(files["README.md"].includes(links[3]));
assert.equal(files["index.html"], await readFile(new URL("../index.html", import.meta.url), "utf8"));

const guidePath = "public/llms.txt";
const agentGuide = await readFile(new URL("../dist/llms.txt", import.meta.url), "utf8");
assert.equal(agentGuide, files[guidePath]);
assert.ok(html.includes('rel="help" type="text/plain" href="./llms.txt"'));
assert.ok(agentGuide.includes("#try-the-component-in-vue-playground"));
assert.ok(files["README.md"].includes("## Try the component in Vue Playground"));
assert.ok(files["src/playground/App.vue"].includes("Ship on **Friday**."));
assert.ok(files["scripts/vue-playground.mjs"]);

const markdown = "src/MarkdownFile.vue";
assert.ok(files["README.md"].includes(`[${markdown}](${markdown})`));
assert.equal(files[markdown], await readFile(new URL(`../${markdown}`, import.meta.url), "utf8"));
const archive = `${page}gotipe-vue-markdown.zip`;
assert.ok(html.includes('href="#offline"'), "Missing link to the offline editor");
const offline = html.match(/<p id="offline" tabindex="-1">([\s\S]+?)<\/p>/)?.[1];
assert.ok(offline?.includes(`href="${archive}" download`));
assert.ok(offline.includes(`href="${archive}.sha256"`));
const single = page + "Open.html";
assert.ok(offline.includes('href="' + single + '" download'));
assert.ok(offline.includes('href="' + single + '.sha256"'));
assert.ok(files["README.md"].includes("](" + single + ".sha256)"));
const replies = [
  "https://docs.google.com/forms/d/e/1FAIpQLSd_CdryJMyw_1_iylJK2gUJvXXh-iW1sQ2OmncSuA1cu9CBGg/viewform",
  "https://github.com/veniameen/gotipe/issues/2",
  "https://bsky.app/profile/veniameen.bsky.social/post/3n4qpw3dhqk2i",
];
assert.deepEqual([...offline.matchAll(/href="([^"]+)"/g)].map(([, href]) => href), [
  single, single + ".sha256", ...replies, archive, archive + ".sha256",
]);
for (const href of replies) {
  assert.ok(files["README.md"].includes("](" + href + ")"));
}
assert.ok(offline.includes('href="' + replies[0] + '" target="_blank" rel="noopener noreferrer"'));
assert.ok(files["README.md"].includes("[Answer one question](" + replies[0] + ") without signing in"));
for (const term of ["without signing in", "Open.html", "Ctrl+S", "Cmd+S", "same tab", "public"]) {
  assert.ok(offline.includes(term), term);
}
assert.ok(files["README.md"].includes(`](${page}#offline)`));
assert.ok(files["README.md"].includes(`](${archive})`));
assert.ok(files["README.md"].includes(`](${archive}.sha256)`));
assert.ok(files["README.md"].includes('node preview.mjs "../my-plan.md"'));
assert.ok(files["README.md"].includes("](src/useDraftDownload.ts)"));
assert.ok(files["README.md"].includes("**Open.html**"));
assert.ok(files["README.md"].includes("](#edit-a-copy-offline)"));
assert.ok(files["README.md"].includes("](#edit-an-existing-markdown-file-in-vue)"));
for (const path of ["src/openLocal.ts", "src/checkPlanCopy.ts", "scripts/preview.mjs", "scripts/serve-plan.mjs", "src/useDraftDownload.ts"]) {
  assert.equal(files[path], await readFile(new URL("../" + path, import.meta.url), "utf8"));
}
const { dependencies } = JSON.parse(files["package.json"]);
const lock = JSON.parse(files["package-lock.json"]);
// Include type-only imports. A reader copying only MarkdownFile.vue cannot compile App.vue.
const [guide, app] = files["README.md"].split("```vue\n");
assert.ok(app);
const instructions = guide.slice(guide.lastIndexOf("\n### "));
for (const [, path] of app.split("\n```")[0].matchAll(/from "\.\/([^"]+)"/g)) {
  const name = "src/" + (path.endsWith(".vue") ? path : path + ".ts");
  assert.ok(files[name] && instructions.includes("](" + name + ")"), "Missing file in setup instructions: " + name);
}
const required = ["@gotipe/core", "@gotipe/markdown", "@gotipe/vue"];
for (const name of required) {
  assert.equal(dependencies[name], lock.packages["node_modules/" + name].version);
}
const install = required.map((name) => name + "@" + dependencies[name]).join(" ");
assert.ok(instructions.includes("npm install " + install + "\n"));

const meta = Object.fromEntries([...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)]
  .map(([, key, value]) => [key, value]));
assert.ok(html.includes(`<link rel="canonical" href="${page}"`));
assert.equal(meta["og:url"], page);
assert.ok(meta.description?.includes("Vue 3"));
assert.equal(meta["twitter:card"], "summary_large_image");
for (const channel of ["og", "twitter"]) {
  assert.equal(meta[`${channel}:title`], html.match(/<title>(.+?)<\/title>/)?.[1]);
  assert.equal(meta[`${channel}:description`], meta.description);
  assert.equal(meta[`${channel}:image`], preview);
  assert.ok(meta[`${channel}:image:alt`]?.includes("GoTipe"));
}
console.log("Verified the Vue page, guide and feedback links, and sharing metadata.");
