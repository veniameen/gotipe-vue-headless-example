import { createHash } from "node:crypto";
import { copyFile, lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = await realpath(fileURLToPath(new URL("../", import.meta.url)));
const output = join(root, "dist/stackblitz");
const require = createRequire(import.meta.url);
const sdkRoot = dirname(require.resolve("@stackblitz/sdk/package.json"));
const sdk = JSON.parse(await readFile(join(sdkRoot, "package.json"), "utf8"));
const lock = JSON.parse(await readFile(join(root, "package-lock.json"), "utf8"));
const lockedSdk = lock.packages["node_modules/@stackblitz/sdk"];
if (sdk.version !== "1.11.1" || lockedSdk?.version !== sdk.version || sdk.license !== "MIT") {
  throw new Error("The launcher requires the pinned MIT @stackblitz/sdk 1.11.1 package.");
}

// Public source only. Keep the build inputs here so the imported copy can build too.
// Generated output, dependencies, Git metadata and local evidence are never inputs.
const sourcePaths = [
  ".github/workflows/pages.yml",
  ".gitignore",
  "LICENSE",
  "README.md",
  "index.html",
  "launcher/NOTICE.md",
  "launcher/index.html",
  "launcher/launch.js",
  "package-lock.json",
  "package.json",
  "scripts/build-stackblitz.mjs",
  "scripts/check-page.mjs",
  "scripts/vue-playground.mjs",
  "src/playground/App.vue",
  "public/llms.txt",
  "scripts/package-markdown.py",
  "scripts/plan.mjs",
  "scripts/serve-plan.mjs",
  "scripts/preview.mjs",
  "scripts/preview-notices.mjs",
  "src/useDraftDownload.ts",
  "src/openLocal.ts",
  "src/checkPlanCopy.ts",
  "scripts/check-local-preview.mjs",
  "src/App.vue",
  "src/MarkdownFile.vue",
  "src/NotesEditor.vue",
  "src/main.ts",
  "src/styles.css",
  "tsconfig.json",
  "vite.config.ts",
];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const describe = (bytes) => ({ bytes: bytes.length, sha256: sha256(bytes) });
const files = {};
const sourceFiles = {};
for (const path of sourcePaths) {
  const absolute = join(root, path);
  if (!(await lstat(absolute)).isFile() || await realpath(absolute) !== absolute) {
    throw new Error(`Expected a regular public source file: ${path}`);
  }
  const bytes = await readFile(absolute);
  const text = bytes.toString("utf8");
  if (!Buffer.from(text, "utf8").equals(bytes)) {
    throw new Error(`Expected UTF-8 text: ${path}`);
  }
  files[path] = text;
  sourceFiles[path] = describe(bytes);
}

await mkdir(output, { recursive: true });
const fileMap = Buffer.from(`${JSON.stringify(files, null, 2)}\n`);
await writeFile(join(output, "files.json"), fileMap);

const assetSources = {
  "index.html": join(root, "launcher/index.html"),
  "launch.js": join(root, "launcher/launch.js"),
  "styles.css": join(root, "src/styles.css"),
  "sdk.m.js": join(sdkRoot, "bundles/sdk.m.js"),
  "SDK-LICENSE.md": join(sdkRoot, "LICENSE.md"),
  "SDK-NOTICE.md": join(root, "launcher/NOTICE.md"),
};
const assets = {};
for (const [name, source] of Object.entries(assetSources)) {
  await copyFile(source, join(output, name));
  assets[name] = describe(await readFile(join(output, name)));
}

const manifest = {
  schemaVersion: 1,
  repository: "https://github.com/veniameen/gotipe-vue-headless-example",
  sourceFiles,
  fileMap: { path: "files.json", ...describe(fileMap) },
  assets,
  sdk: {
    name: sdk.name,
    version: sdk.version,
    license: sdk.license,
    upstream: "https://github.com/stackblitz/sdk",
    tarball: lockedSdk.resolved,
    integrity: lockedSdk.integrity,
  },
};
await writeFile(join(output, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`StackBlitz launcher: ${sourcePaths.length} public source files; SDK ${sdk.version}.`);
