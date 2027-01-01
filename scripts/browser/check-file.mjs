import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const demo = "https://veniameen.github.io/gotipe-vue-headless-example/";
const publishedFile = demo + "Open.html";

// Exercise the archive's exact bytes before deploying anything to Pages.
async function hostedCopy(t) {
  const html = await readFile("Open.html");
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 320, height: 740 }, serviceWorkers: "block" });
  page.setDefaultTimeout(5000);
  const unexpected = [];
  await page.context().route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === "GET" && req.isNavigationRequest()) {
      if (url.pathname.endsWith("/Open.html")) return route.fulfill({ contentType: "text/html", body: html });
      if (url.href === demo) return route.fulfill({ contentType: "text/html", body: '<p id="offline">Demo</p>' });
    }
    unexpected.push(req.url());
    return route.abort();
  });
  t.after(() => assert.deepEqual(unexpected, []));
  return page;
}

test("the hosted Open.html offers the original download and a way back to the Vue demo", async (t) => {
  const page = await hostedCopy(t);
  await page.goto(publishedFile + "?test=1#section");
  assert.ok(await page.getByLabel("Open Markdown file").isDisabled());
  const links = page.locator("#file-status a");
  assert.equal(await links.count(), 2);
  const save = page.getByRole("link", { name: "Download Open.html" });
  assert.equal(await save.getAttribute("href"), publishedFile);
  assert.equal(await save.getAttribute("download"), "Open.html");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  // Chromium downloads bypass request routing and would fetch the previous release from Pages.
  // Stop the default action at the last event handler and check what the click would download.
  await page.evaluate(() => {
    window.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (event.isTrusted && !event.defaultPrevented && link) link.dataset.requested = link.download;
      event.preventDefault();
    }, { once: true });
  });
  await save.click();
  assert.equal(await save.getAttribute("data-requested"), "Open.html");
  assert.ok(await page.getByLabel("Open Markdown file").isDisabled());
  await page.getByRole("link", { name: "Vue demo" }).click();
  await page.waitForURL(demo + "#offline");
  assert.equal(await page.evaluate(() => document.referrer), "");
});

test("copies on other origins, other paths and in frames never offer a picker or download", async (t) => {
  const page = await hostedCopy(t);
  async function checkBlocked(scope) {
    assert.ok(await scope.getByLabel("Open Markdown file").isDisabled());
    assert.match(await scope.locator("#file-status").innerText(), /desktop browser/);
    assert.equal(await scope.locator("a").count(), 0);
  }
  for (const address of [
    "https://example.org/gotipe-vue-headless-example/Open.html",
    "https://veniameen.github.io/other/Open.html",
  ]) {
    await page.goto(address);
    await checkBlocked(page);
  }
  await page.goto(demo);
  await page.setContent(`<iframe src="${publishedFile}"></iframe>`);
  await checkBlocked(page.frameLocator("iframe"));
});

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
  assert.equal(await page.locator("#file-status a").count(), 0);
  const notices = await page.locator("#licenses").evaluate((tag) => tag.content.textContent);
  assert.equal(notices, (await readFile("LICENSE", "utf8")) + "\n" + (await readFile("NOTICES.txt", "utf8")));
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

async function requestCopy(page, path) {
  await page.locator('[contenteditable="true"]').waitFor();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.keyboard.press("ControlOrMeta+s"),
  ]);
  await file.saveAs(path);
}

const replyLinks = [
  ["Answer one question", "https://docs.google.com/forms/d/e/1FAIpQLSd_CdryJMyw_1_iylJK2gUJvXXh-iW1sQ2OmncSuA1cu9CBGg/viewform"],
  ["GitHub", "https://github.com/veniameen/gotipe/issues/2"],
  ["Bluesky", "https://bsky.app/profile/veniameen.bsky.social/post/3n4qpw3dhqk2i"],
];

async function checkCopy(page, file, expected) {
  const input = page.getByLabel("Check saved plan copy");
  await input.setInputFiles(file);
  await page.waitForFunction(() => !document.getElementById("local-file")?.disabled);
  const message = await page.locator("#file-status").textContent();
  assert.match(message, expected);
  assert.match(message, /Answer one question without signing in/);
  assert.ok(message.includes("Sign in") && message.includes("public"));
  assert.doesNotMatch(message, /README/);
  const links = page.locator("#file-status a");
  assert.equal(await links.count(), replyLinks.length);
  for (const [i, [name, url]] of replyLinks.entries()) {
    const link = links.nth(i);
    assert.ok(await link.isVisible());
    assert.equal(await link.textContent(), name);
    assert.equal(await link.getAttribute("href"), url);
    assert.equal(await link.getAttribute("target"), "_blank");
    assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
  }
  assert.ok(message.includes("Leave out file details."));
  assert.equal(await input.inputValue(), "");
}

test("reselect the saved plan, verify the second duplicate task and reject other bytes", async (t) => {
  const { page, dir, picker } = await open(t);
  const original = "\uFEFF---\r\nid: 0042\r\n---\r\n\r\n## Website\r\n- [ ] Check the links\r\n\r\n## Mobile\r\n- [ ] Check the links\r\n";
  const file = join(dir, "private plan.md");
  const path = join(dir, "saved.md");
  await writeFile(file, original);
  await picker.setInputFiles(file);
  const compare = page.getByLabel("Check saved plan copy");
  await compare.waitFor({ state: "visible" });
  assert.equal(await compare.count(), 1);
  assert.ok(await compare.isDisabled());
  const tasks = page.getByRole("checkbox");
  await tasks.nth(1).click();
  await requestCopy(page, path);
  const expected = original.replace("## Mobile\r\n- [ ]", "## Mobile\r\n- [x]");
  assert.deepEqual(await readFile(path), Buffer.from(expected));
  assert.doesNotMatch(await page.locator("#file-status").textContent(), /matches/i);
  const before = await page.locator("pre").textContent();
  for (const other of [original, expected.slice(1), expected.replaceAll("\r\n", "\n"),
    expected.replace("0042", "0043"), original.replace("[ ]", "[x]")]) {
    await checkCopy(page, { name: "saved.md", mimeType: "text/markdown", buffer: Buffer.from(other) },
      /does not match/);
  }
  await checkCopy(page, path, /matches.*Only line 9 changed. One byte changed from \[ \] to \[x\]/);
  const requests = [];
  const context = page.context();
  await context.route("**/*", async (route) => {
    const request = route.request();
    requests.push([request.method(), request.url(), request.headers().referer, request.postData()]);
    await route.fulfill({ contentType: "text/html", body: "<title>Simulated reply page</title>" });
  });
  for (const [i, [, url]] of replyLinks.entries()) {
    const reply = page.locator("#file-status a").nth(i);
    await reply.focus();
    const [tab] = await Promise.all([
      context.waitForEvent("page", { timeout: 5000 }),
      reply.press("Enter"),
    ]);
    await tab.waitForLoadState();
    assert.equal(await tab.evaluate(() => window.opener === null && !document.referrer), true);
    assert.deepEqual(requests.splice(0), [["GET", url, undefined, null]]);
    await tab.close();
    assert.equal(await page.locator("pre").textContent(), before);
  }
  assert.deepEqual(requests, []);
  await context.unrouteAll();
  assert.ok(await tasks.nth(1).isChecked());
  assert.equal(await page.locator("#file-status a").count(), replyLinks.length);
  assert.equal(await page.locator("pre").textContent(), before);
  assert.doesNotMatch(await page.locator("#file-status").textContent(), /private|Mobile|links|0042/);
  await tasks.first().click();
  assert.ok(await compare.isDisabled());
  assert.equal(await page.locator("#file-status a").count(), 0);
  assert.doesNotMatch(await page.locator("#file-status").textContent(), /matches/);
  const both = join(dir, "both.md");
  await requestCopy(page, both);
  await checkCopy(page, path, /does not match/);
  await checkCopy(page, both, /matches.*Review/);
  await page.getByRole("button", { name: "notes.md" }).click();
  await requestCopy(page, join(dir, "notes.md"));
  assert.ok(await compare.isDisabled());
  assert.equal(await page.locator("#file-status a").count(), 0);
  assert.doesNotMatch(await page.locator("#file-status").textContent(), /matches/);
  assert.deepEqual(await readFile(file), Buffer.from(original));
});

test("no edit, delayed read after a new request and a retry on the same path", async (t) => {
  const { page, dir, picker } = await open(t);
  const input = page.getByLabel("Check saved plan copy");
  const file = join(dir, "memo.md");
  await writeFile(file, "Friday\n");
  await picker.setInputFiles(file);
  const first = join(dir, "first.md");
  await requestCopy(page, first);
  await checkCopy(page, first, /No change/);
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      File.prototype.arrayBuffer = read;
      return new Promise(resolve => {
        window.resumeRead = () => resolve(read.call(this));
      });
    };
  });
  await input.setInputFiles(first);
  await page.waitForFunction(() => !!window.resumeRead);
  const editor = page.locator("[contenteditable=true]");
  await editor.click();
  await page.keyboard.press("End");
  await page.keyboard.type("!");
  const second = join(dir, "second.md");
  await requestCopy(page, second);
  await page.evaluate(() => window.resumeRead());
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
  assert.doesNotMatch(await page.locator("#file-status").textContent(), /No change|matches/);
  await checkCopy(page, first, /does not match/);
  await checkCopy(page, second, /matches.*Only line 1 changed/);
  await checkCopy(page, second, /matches.*Only line 1 changed. Check the whole line/);
});

test("a failed read cannot leave a previous match visible", async (t) => {
  const { page, dir, picker } = await open(t);
  const original = join(dir, "sample.md");
  await writeFile(original, "Plan\n");
  await picker.setInputFiles(original);
  const copy = join(dir, "copy.md");
  await requestCopy(page, copy);
  await checkCopy(page, copy, /No change/);
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      File.prototype.arrayBuffer = read;
      return Promise.reject(new Error("Cannot read this file"));
    };
  });
  await checkCopy(page, copy, /Could not read/);
  assert.doesNotMatch(await page.locator("#file-status").textContent(), /matches/);
  await checkCopy(page, copy, /No change/);
  assert.equal(await page.locator("pre").textContent(), JSON.stringify("Plan\n"));
});

test("one task toggle preserves a contiguous list, duplicate labels, YAML and CRLF", async (t) => {
  const { page, dir, picker } = await open(t);
  const original = "\uFEFF---\r\nid: 0042\r\n---\r\n\r\n## Release\r\n" +
    "- [X] Done\r\n- [ ] Проверка 📝 e\u0301 [beta]\r\n- [ ] Проверка 📝 e\u0301 [beta]\r\n" +
    "    - [ ]\tConfirm  \r\n\r\n[Guide](./docs)\r\n";
  const file = join(dir, "check.md");
  const path = join(dir, "saved.md");
  await writeFile(file, original);
  await picker.setInputFiles(file);
  const tasks = page.getByRole("checkbox");
  const check = async (expected) => {
    await requestCopy(page, path);
    assert.deepEqual(await readFile(path), Buffer.from(expected));
    assert.deepEqual(await readFile(file), Buffer.from(original));
  };
  await tasks.nth(2).click();
  const first = original.replace("[ ] Проверка 📝 e\u0301 [beta]\r\n    ", "[x] Проверка 📝 e\u0301 [beta]\r\n    ");
  assert.notEqual(first, original);
  await check(first);
  await checkCopy(page, path, /Only line 8 changed. One byte changed from \[ \] to \[x\]/);
  await tasks.nth(3).click();
  const both = first.replace("[ ]\tConfirm", "[x]\tConfirm");
  await check(both);
  await tasks.first().click();
  await check(both.replace("[X]", "[ ]"));
  await page.locator('[contenteditable="true"]').first().focus();
  await page.keyboard.press("ControlOrMeta+z");
  await check(both);
  await page.keyboard.press("ControlOrMeta+z");
  await check(first);
  await page.keyboard.press("ControlOrMeta+z");
  await check(original);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await check(first);
  await page.reload();
  await picker.setInputFiles(path);
  await tasks.nth(3).waitFor();
  assert.deepEqual(await tasks.evaluateAll((items) => items.map((box) => box.checked)), [true, false, true, false]);
  await check(first);
});

test("replacing the second marked deadline and undoing it preserve both tasks' underscores", async (t) => {
  const { page, dir, picker } = await open(t);
  const file = join(dir, "deadlines.md");
  const path = join(dir, "saved.md");
  const task = "- [ ] Ship __Friday__ now\n";
  const original = task + task;
  await writeFile(file, original);
  await picker.setInputFiles(file);
  const editor = page.locator('[contenteditable="true"]');
  await editor.getByText("Friday", { exact: true }).nth(1).dblclick();
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "Friday");
  await page.keyboard.insertText("Sunday");
  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from(task + task.replace("Friday", "Sunday")));
  await checkCopy(page, path, /Only line 2 changed/);

  await editor.focus();
  await page.keyboard.press("ControlOrMeta+z");
  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from(original));
  assert.deepEqual(await readFile(file), Buffer.from(original));
  await checkCopy(page, path, /No change from the opening file/);
});

test("an IME replacement keeps the selected word bold and the timestamp literal", async (t) => {
  const { page, dir, picker } = await open(t);
  const file = join(dir, "minutes.md");
  const path = join(dir, "saved.md");
  const original = "\uFEFF---\r\nid: 0042\r\n---\r\n\r\n[03:12] Due __Friday__ at noon.\r\n\r\n[Guide](./docs/start.md)\r\n";
  const replacement = "月曜日";
  const expected = original.replace("Friday", replacement);
  await writeFile(file, original);
  await picker.setInputFiles(file);
  const editor = page.locator('[contenteditable="true"]');
  await editor.getByText("Friday", { exact: true }).dblclick();
  assert.equal(await page.evaluate(() => getSelection().toString()), "Friday");

  // Insert through Chromium's composition path. Plain insertText misses this regression.
  const input = await page.context().newCDPSession(page);
  await input.send("Input.imeSetComposition", {
    text: replacement, selectionStart: replacement.length, selectionEnd: replacement.length,
  });
  await input.send("Input.insertText", { text: replacement });
  await input.detach();

  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from(expected));
  assert.deepEqual(await readFile(file), Buffer.from(original));
  await checkCopy(page, path, /Only line 5 changed/);
  await page.reload();
  await picker.setInputFiles(path);
  await editor.waitFor();
  assert.equal(await page.locator("pre").textContent(), JSON.stringify(expected));
  assert.ok(await editor.locator("strong, b").filter({ hasText: replacement }).isVisible());
});

test("a word beside a bold link preserves its syntax, paragraph wrapping, YAML and CRLF", async (t) => {
  const { page, dir, picker } = await open(t);
  const file = join(dir, "guide plan.md");
  const path = join(dir, "saved.md");
  const original = "---\r\nid: 0042\r\n---\r\n\r\nSee\r\n**[bold link](./guide.md)** Friday\r\n";
  await writeFile(file, original);
  await picker.setInputFiles(file);
  const editor = page.locator('[contenteditable="true"]');
  await editor.getByText("Friday", { exact: false }).click();
  await page.keyboard.press("End");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowLeft");
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "Friday");
  await page.keyboard.insertText("Sunday");
  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from(original.replace("Friday", "Sunday")));
  assert.deepEqual(await readFile(file), Buffer.from(original));
  await checkCopy(page, path, /Only line 6 changed/);
});

test("text resembling Markdown stays literal and a full undo restores the opening bytes", async (t) => {
  const { page, dir, picker } = await open(t);
  const path = join(dir, "saved.md");
  const source = "Read __guide__ by Friday.\n";
  await picker.setInputFiles({ name: "plan.md", buffer: Buffer.from(source), mimeType: "text/markdown" });
  const editor = page.locator('[contenteditable="true"]');
  await editor.getByText("Friday", { exact: false }).click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Shift+ArrowLeft");
  assert.equal(await page.evaluate(() => window.getSelection().toString()), "Friday");
  // Ending exactly at the closing ** would activate the editor's bold shortcut.
  await page.keyboard.insertText("**Sunday** then");
  assert.equal(await editor.innerText(), "Read guide by **Sunday** then.");
  await requestCopy(page, path);
  assert.ok((await readFile(path, "utf8")).includes("\\*\\*Sunday\\*\\*"));
  await page.keyboard.press("ControlOrMeta+z");
  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from(source));
  await checkCopy(page, path, /No change from the opening file/);
});

test("a word typed after a task toggle still reaches the downloaded plan", async (t) => {
  const { page, dir, picker } = await open(t);
  const file = join(dir, "draft.md");
  const path = join(dir, "saved.md");
  const source = "- [ ] Submit\n\nFriday\n";
  await writeFile(file, source);
  await picker.setInputFiles(file);
  await page.getByRole("checkbox").click();
  await page.getByText("Friday", { exact: true }).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" at noon");
  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from("- [x] Submit\n\nFriday at noon\n"));
  assert.deepEqual(await readFile(file), Buffer.from(source));
});

test("a task below an ordinary bullet keeps its tabs, brackets and trailing spaces", async (t) => {
  const { page, dir, picker } = await open(t);
  const source = "- Ready\n  - [ ]\tShip [beta]  \n";
  const path = join(dir, "checked.md");
  await picker.setInputFiles({ name: "plan.md", buffer: Buffer.from(source), mimeType: "text/markdown" });
  await page.getByRole("checkbox").click();
  await requestCopy(page, path);
  assert.deepEqual(await readFile(path), Buffer.from(source.replace("[ ]", "[x]")));
  await checkCopy(page, path, /Only line 2 changed. One byte changed/);
});
