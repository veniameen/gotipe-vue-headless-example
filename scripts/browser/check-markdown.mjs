import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";
import { chromium } from "playwright-core";

// Run in the extracted ZIP so the test exercises the same files a reader gets.
async function openPlan(t, browser, original) {
  const dir = await mkdtemp(join(tmpdir(), "vue-draft-"));
  const file = join(dir, "draft.md");
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(file, original);
  return { page: await openFile(t, browser, file), file };
}

async function openFile(t, browser, file) {
  const command = process.env.GOTIPE_PREVIEW === "1" ? "preview.mjs" : "scripts/plan.mjs";
  const preview = spawn(process.execPath, [command, file], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  const done = once(preview, "exit");
  t.after(async () => {
    preview.kill();
    await done;
  });
  const page = await browser.newPage({ viewport: { width: 375, height: 760 }, serviceWorkers: "block" });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  for await (const line of createInterface({ input: preview.stdout })) {
    if (!line.startsWith("http://")) continue;
    assert.equal(new URL(line).hostname, "127.0.0.1");
    const unexpected = [];
    await page.context().route("**/*", (route) => {
      const request = route.request();
      if (request.method() === "GET" && request.url().startsWith(line)) return route.continue();
      unexpected.push(request.resourceType());
      return route.abort();
    });
    t.after(() => assert.deepEqual(unexpected, [], "requests outside the private preview"));
    await page.goto(line);
    return page;
  }
  assert.fail("The local preview exited before printing its address.");
}

const cases = [
  { name: "empty file", original: "", edited: "1\n" },
  { name: "header with CRLF", original: "---\r\ntitle: Plan\r\n---\r\n\r\n",
    edited: "---\r\ntitle: Plan\r\n---\r\n\r\n1\r\n" },
  { name: "closing fence at EOF", original: "---\nid: 4\n---", edited: "---\nid: 4\n---\n1\n" },
  { name: "cleared and reopened draft", original: "Z\n", clear: true, edited: "1\n" },
];

test("edit a Markdown draft with no body", { timeout: 90000 }, async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  for (const { name, original, clear, edited } of cases) {
    await t.test(name, async (t) => {
      const { page, file } = await openPlan(t, browser, original);
      const editor = page.locator('[aria-label="Markdown file"][contenteditable="true"]');
      const expectDraft = (text) => page.waitForFunction(
        (quoted) => document.querySelector("pre")?.textContent === quoted,
        JSON.stringify(text),
      );
      async function reopen(text) {
        await page.getByRole("button", { name: "notes.md", exact: true }).click();
        await expectDraft("__Notes__\n\nDraft A\n");
        await page.getByRole("button", { name: "plan.md", exact: true }).click();
        await expectDraft(text);
        await editor.waitFor();
      }

      await expectDraft(original);
      if (clear) {
        await editor.getByText("Z", { exact: true }).click();
        await page.keyboard.press("End");
        await page.keyboard.press("Backspace");
        await expectDraft("");
        await reopen("");
      }
      await editor.click();
      await page.keyboard.type("1");
      await expectDraft(edited);
      await page.keyboard.press("ControlOrMeta+z");
      await expectDraft(clear ? "" : original);
      await page.keyboard.press("ControlOrMeta+Shift+z");
      await expectDraft(edited);
      await reopen(edited);
      await page.reload();
      await expectDraft(original);
      assert.equal(await readFile(file, "utf8"), original);
    });
  }
});

test("download only the active draft and reopen the saved plan", { timeout: 45000 }, async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const original = "---\r\ntime: 16:30\r\nid: 0042\r\n---\r\n\r\nShip Friday.\r\n\r\n[Guide](./guide.md)\r\n";
  const edited = original.replace("Friday", "Monday");
  const { page, file } = await openPlan(t, browser, original);
  const editor = page.locator('[aria-label="Markdown file"][contenteditable="true"]');

  async function saveCopy(name, expected) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.keyboard.press("ControlOrMeta+s"),
    ]);
    assert.equal(download.suggestedFilename(), name);
    const path = join(dirname(file), name);
    await download.saveAs(path);
    assert.deepEqual(await readFile(path), Buffer.from(expected));
    return path;
  }

  await editor.getByText("Ship Friday.", { exact: true }).click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowLeft");
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "Friday");
  await page.keyboard.type("Monday");
  const copy = await saveCopy("plan-copy.md", edited);

  await page.getByRole("button", { name: "notes.md", exact: true }).click();
  await editor.getByText("Draft A", { exact: true }).click();
  await page.keyboard.press("End");
  await page.keyboard.type("1");
  await saveCopy("notes-copy.md", "__Notes__\n\nDraft A1\n");

  const reopened = await openFile(t, browser, copy);
  await reopened.getByText("Ship Monday.", { exact: true }).waitFor();
  assert.equal(await reopened.locator("pre").textContent(), JSON.stringify(edited));
  assert.deepEqual(await readFile(copy), Buffer.from(edited));
  assert.deepEqual(await readFile(file), Buffer.from(original));
});
