import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

// Use only Open.html from the extracted download. The path has spaces on purpose.
async function open(t) {
  const dir = await mkdtemp(join(tmpdir(), "Offline plan "));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const target = join(dir, "Open.html");
  await writeFile(target, await readFile(resolve("Open.html")));
  const url = pathToFileURL(target).href;
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, offline: true });
  page.setDefaultTimeout(5000);
  const external = [];
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("request", (req) => {
    if (req.url() !== url && !req.url().startsWith("blob:")) external.push(req.url());
  });
  await page.goto(url);
  const picker = page.getByLabel("Open Markdown file");
  assert.ok(await picker.isEnabled());
  t.after(() => {
    assert.deepEqual(external, []);
    assert.deepEqual(failures, []);
  });
  return { page, dir, picker, url };
}

test("a local edit survives a download and reopening without a server", async (t) => {
  const { page, dir, picker, url } = await open(t);
  const original = "\uFEFF---\r\nid: 0042\r\ntitle: Дата 📝 e\u0301\r\n---\r\n\r\nFriday\r\n\r\n[Guide](https://example.org/guide)\r\n";
  const file = join(dir, "private plan.MD");
  await writeFile(file, original);
  await picker.setInputFiles(file);
  const editor = page.locator('[aria-label="Markdown file"][contenteditable="true"]');
  await editor.waitFor();
  assert.equal(await picker.count(), 0);
  assert.equal(await page.locator("pre").textContent(), JSON.stringify(original));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await editor.getByText("Guide", { exact: true }).click({ modifiers: ["ControlOrMeta"] });
  assert.equal(page.url(), url);
  assert.equal(page.context().pages().length, 1);
  await editor.getByText("Friday", { exact: true }).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" at noon");
  const expected = original.replace("Friday", "Friday at noon");
  const [copy] = await Promise.all([
    page.waitForEvent("download"),
    page.keyboard.press("ControlOrMeta+s"),
  ]);
  assert.equal(copy.suggestedFilename(), "plan-copy.md");
  const saved = join(dir, copy.suggestedFilename());
  await copy.saveAs(saved);
  assert.deepEqual(await readFile(file), Buffer.from(original));
  assert.deepEqual(await readFile(saved), Buffer.from(expected));
  await page.reload();
  assert.equal(await editor.count(), 0);
  await picker.setInputFiles(saved);
  await editor.waitFor();
  assert.equal(await page.locator("pre").textContent(), JSON.stringify(expected));
});

test("reject unreadable inputs and let the next valid file open", async (t) => {
  const { page, picker } = await open(t);
  for (const [name, buffer] of [
    ["file.txt", Buffer.from("ok")],
    ["file.md", Buffer.of(0xff)],
    ["binary.md", Buffer.of(65, 0, 66)],
    ["large.md", Buffer.alloc(1024 * 1024 + 1, 65)],
  ]) {
    await picker.setInputFiles({ name, buffer, mimeType: "text/markdown" });
    await page.getByText("Could not read the file.", { exact: false }).waitFor();
    assert.ok(await picker.isEnabled());
    assert.equal(await page.locator("pre").count(), 0);
  }
  const text = 'Do not interpret \u0060</script>\u0060 as markup.\n\n[Guide](https://example.org)\n';
  await picker.setInputFiles({ name: "test.md", buffer: Buffer.from(text), mimeType: "text/plain" });
  assert.equal(await page.locator("pre").textContent(), JSON.stringify(text));
  assert.equal(await page.locator("script").count(), 1);
});

test("the physical Save key works with Cyrillic input", async (t) => {
  const { page, picker, dir } = await open(t);
  const text = "План 📝\n";
  await picker.setInputFiles({ name: "test.md", buffer: Buffer.from(text), mimeType: "text/plain" });
  const editor = page.locator('[aria-label="Markdown file"][contenteditable="true"]');
  await editor.waitFor();
  const stopped = (key) => editor.evaluate((field, key) => !field.dispatchEvent(
    new KeyboardEvent("keydown", { key, code: "KeyS", bubbles: true, cancelable: true, ctrlKey: true }),
  ), key);
  // A remapped Latin shortcut still belongs to the browser.
  assert.equal(await stopped("o"), false);
  const [download, handled] = await Promise.all([
    page.waitForEvent("download"),
    stopped("ы"),
  ]);
  assert.equal(handled, true);
  const path = join(dir, "after.md");
  await download.saveAs(path);
  assert.deepEqual(await readFile(path), Buffer.from(text));
  assert.equal(await editor.evaluate((field) => field.spellcheck), false);
});
