import { randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";

const limit = 1024 * 1024;
const policy = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

async function readPlan(path, command) {
  if (!path || process.argv.length !== 3 || !/\.md$/i.test(path)) {
    throw new Error(`Run node ${command} ../plan.md from the extracted Markdown project.`);
  }
  const info = await stat(path);
  if (!info.isFile() || info.size > limit)
    throw new Error("Choose a regular Markdown file up to 1 MiB.");
  const bytes = await readFile(path);
  if (bytes.length > limit || bytes.includes(0))
    throw new Error("Choose a UTF-8 Markdown file up to 1 MiB.");
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
}

// Use the same read-only server for the source build and the offline preview.
export async function servePlan(command, loadAssets) {
  const plan = await readPlan(process.argv[2], command);
  const files = await loadAssets();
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
