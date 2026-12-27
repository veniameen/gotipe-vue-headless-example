import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";

// The archive check invokes this test in a clean extraction.
const run = [process.env.GOTIPE_PREVIEW === "1" ? "preview.mjs" : "scripts/plan.mjs"];
async function tempPlan(t) {
  const dir = await mkdtemp(join(tmpdir(), "vue-plan-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return join(dir, "local notes.md");
}

test("the extracted project rejects invalid inputs before serving", async (t) => {
  const fixture = await tempPlan(t);
  const cases = [
    [[], "plan.md"],
    [["../not-markdown.txt"], "plan.md"],
    [[fixture], "Could not read"],
    [[fixture], "UTF-8", Buffer.of(0xff)],
    [[fixture], "UTF-8", Buffer.of(65, 0, 66)],
    [[fixture], "1 MiB", Buffer.alloc(1024 * 1024 + 1, 65)],
  ];
  for (const [args, hint, bytes] of cases) {
    if (bytes) await writeFile(fixture, bytes);
    const check = spawnSync(process.execPath, [...run, ...args], {
      encoding: "utf8",
      timeout: 10000,
    });
    assert.equal(check.status, 1);
    assert.ok(check.stderr.includes(hint));
    assert.equal(check.stdout, "");
  }
});

test(
  "serve a private snapshot with the bundled client and no directory access",
  { timeout: 30000 },
  async (t) => {
    const fixture = await tempPlan(t);
    const original =
      "\uFEFF---\r\ntitle: 📝 e\u0301\r\n---\r\n\r\nChange Friday to Monday\r\n\r\n`</script> $&`\r\n";
    await writeFile(fixture, original);
    const child = spawn(process.execPath, [...run, fixture], {
      stdio: ["ignore", "pipe", "inherit"],
    });
    const done = once(child, "exit");
    t.after(async () => {
      child.kill();
      await done;
    });
    const output = createInterface({ input: child.stdout });
    let address;
    for await (const line of output) {
      assert.ok(!line.includes("local notes"));
      if (line.startsWith("http://")) {
        address = new URL(line);
        break;
      }
    }
    assert.equal(address?.hostname, "127.0.0.1");
    assert.notEqual(address.pathname, "/");
    const response = await fetch(address);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.match(response.headers.get("content-security-policy"), /default-src 'none'/);
    const html = await response.text();
    assert.ok(!html.includes("</script> $&"));
    assert.ok(!html.includes("local notes"));
    const seed = html.match(/<script type="application\/json" id="local-plan">([^<]+)<\/script>/);
    assert.equal(JSON.parse(seed[1]), original);
    assert.match(html, /Edit a word in your local copy/);
    const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)];
    assert.ok(assets.length >= 2);
    for (const [, path] of assets) {
      const asset = await fetch(new URL(path, address));
      assert.equal(asset.status, 200);
      assert.ok(!(await asset.text()).includes("local notes.md"));
    }
    for (const path of [
      "/",
      "/package.json",
      "package.json",
      "src/main.ts",
      "preview.mjs",
      "scripts/serve-plan.mjs",
      "preview/index.html",
      "NOTICES.txt",
      "../local%20notes.md",
    ]) {
      assert.equal((await fetch(new URL(path, address))).status, 404);
    }
    assert.equal((await fetch(address, { method: "POST" })).status, 404);
    assert.equal(await readFile(fixture, "utf8"), original);
    await writeFile(fixture, "A new revision");
    assert.equal(await (await fetch(address)).text(), html);
  },
);
