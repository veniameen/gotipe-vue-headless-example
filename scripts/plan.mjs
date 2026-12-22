import { randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { build } from "vite";

// Only the extracted Markdown project has the two-file entry point.
const root = fileURLToPath(new URL("../", import.meta.url));
const limit = 1024 * 1024;
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

async function readPlan(path) {
  if (!path || process.argv.length !== 3 || !/\.md$/i.test(path)) {
    throw new Error("Run node scripts/plan.mjs ../plan.md from the extracted Markdown project.");
  }
  const info = await stat(path);
  if (!info.isFile() || info.size > limit)
    throw new Error("Choose a regular Markdown file up to 1 MiB.");
  const bytes = await readFile(path);
  if (bytes.length > limit || bytes.includes(0))
    throw new Error("Choose a UTF-8 Markdown file up to 1 MiB.");
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
}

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
  const plan = await readPlan(process.argv[2]);
  const files = await assets();
  const page = files.get("");
  const marker = '<div id="app"></div>';
  const hint = "Change Friday to Monday";
  if (!page?.body.includes(marker) || !page.body.includes(hint)) {
    throw new Error("Unexpected Markdown template. Extract a fresh copy.");
  }
  // Keep the text out of the bundle. Strings like </script> and $& are ordinary Markdown.
  const encoded = JSON.stringify(plan).replaceAll("<", "\\u003c");
  page.body = page.body
    .replace(hint, "Edit a word in your local copy")
    .replace(
      marker,
      () => `<script type="application/json" id="local-plan">${encoded}</script>${marker}`,
    );

  const prefix = `/${randomUUID()}/`;
  const server = createServer((request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Content-Security-Policy", policy);
    const expectedHost = `127.0.0.1:${server.address().port}`;
    const asset =
      request.method === "GET" &&
      request.headers.host === expectedHost &&
      request.url.startsWith(prefix) &&
      files.get(request.url.slice(prefix.length));
    if (!asset) return response.writeHead(404).end();
    response.setHeader("Content-Type", `${asset.type}; charset=utf-8`);
    response.end(asset.body);
  });
  server.on("error", () => {
    console.error("Could not start the local preview.");
    process.exitCode = 1;
  });
  server.listen(0, "127.0.0.1", () => {
    console.log("Open this private address on this computer. Stop with Ctrl+C.");
    console.log(`http://127.0.0.1:${server.address().port}${prefix}`);
  });
}

main().catch((error) => {
  console.error(
    error.code
      ? "Could not read the file or build the example. Check the path, UTF-8 and npm install."
      : error.message,
  );
  process.exitCode = 1;
});
