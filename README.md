# GoTipe with Vue: keep the selection when a toolbar is clicked

This Vue 3 rich text editor uses Vite, TypeScript and GoTipe’s MIT-licensed core and Vue adapter. Select **word** in the editor, click **Bold**, and compare the document with the generated Markdown. Undo and redo the change, then unmount the editor to inspect cleanup.

Want to change the code? [Try one Vue component in the browser](#try-the-component-in-vue-playground).
No installation or account required.

Already have a Markdown file? [Edit a copy offline](#edit-a-copy-offline).
[Download Open.html from the demo](https://veniameen.github.io/gotipe-vue-headless-example/#offline)
([SHA-256](https://veniameen.github.io/gotipe-vue-headless-example/Open.html.sha256)) and open the saved file in a desktop browser.
For the editor and its source together, use the ZIP instead.
[Download the Vue Markdown project](https://veniameen.github.io/gotipe-vue-headless-example/gotipe-vue-markdown.zip)
([SHA-256](https://veniameen.github.io/gotipe-vue-headless-example/gotipe-vue-markdown.zip.sha256)).

[Try the toolbar](https://veniameen.github.io/gotipe-vue-headless-example/)
· [Edit in StackBlitz](https://veniameen.github.io/gotipe-vue-headless-example/stackblitz/)

The StackBlitz launcher opens an editable copy without a GitHub import or an account.
Edits remain temporary until you sign in to StackBlitz and fork or save the project;
they do not change this repository. The hosted launcher URL is the reusable entry
point, not the URL of an unsaved StackBlitz session.

[Using Vue in your app?](#edit-an-existing-markdown-file-in-vue)

After Bold, look for `**word**` in the generated Markdown. Did Undo remove just the four asterisks?
[Share your result on GitHub](https://github.com/veniameen/gotipe/issues/new?template=example_result.yml&title=Vue%20toolbar%20selection%20and%20Undo) if you tried it.
One sentence about the sample is enough. The report is public. Leave out private documents and credentials.

## Try the component in Vue Playground

[Open the editable example](https://play.vuejs.org/#eNqdU01v2zAM/SsET0mQShswYIBnex267VZgaI9TD6rNJkptSZDotIXh/z7EcvOBtkPRm0DyPb5HUj3+8F5sO8IM81gF4xkiceeh0XZVKOSosFTWtN4Fhh5+0p3uGv4TKBLDAHfBtaDwfOXYeJKVCyT9mIwKvx0BvQ6RLnW4r92DfQlsp8wp6Fdt2IULZ5ksL6GLlCJHz2vWTC/5th2NVMpWzkaG6LpQERSg8HptPDgLi8XvYGr9tFiIsTQV0sgKxaHDrFcWgB6ZbDTOxgz+nkzhZjnm7cpYykDhJiocQ1XSnZ16nyUpc1G7aqnsMN+3fp7BcfPR3owm17M5FOUkUWx109F3sSLeU893ZLlMiyx37nOm1jeaqdwpyn15Rb7RFUHyDg+G13DpbK2fBFysqboHXhPsF3VLjXsQufQJf7IQyJKSQmF6KAQdjD5r9C01hcIrakhHAuuYFIKcNAQq+/7gdhjy3cmUO+VHanGJ6Q7OWu3FJjqLGfZqCkaFWX96dwozhWtmHzMpq9qKTaypMdsgLLG0vpXH1eefxGfxVdYmsjS2pkeR9vbGKX+UeiJ4lfxwUh/nP3C87uLwr97b4RkxdvnynwGNX+y9rNvujYkPAw7/AL1Hme8=) or [read App.vue](src/playground/App.vue).

Select **Friday** in the preview and type **Monday**. Look for
`Ship on **Monday**.` below the editor. Undo once to restore **Friday**.
To try another sentence, edit `source` in the code pane.

The example uses GoTipe's JavaScript engine. It parses the sentence once and shows
the generated Markdown after edits. It does not save files or keep the original
Markdown spelling. The online playground loads packages from a CDN and can include
your code in a share link. Use sample text only. For your own document,
[edit a copy offline](#edit-a-copy-offline).

The share link contains [the component](src/playground/App.vue) and an import map.
After changing either, run `node scripts/vue-playground.mjs --print` to regenerate
the URL. The build checks the decoded example against the source and locked packages.

## Run

Use Node.js 20.19+ or 22.12+ and npm. The recorded checks used Node.js 24.12.0.
Choose one way to get the project.

- [Download the source ZIP](https://github.com/veniameen/gotipe-vue-headless-example/archive/refs/heads/main.zip) without a GitHub account. Extract it and open a terminal in `gotipe-vue-headless-example-main`.
- For your own GitHub repository, select **Use this template** → **Create a new repository** on [the example page](https://github.com/veniameen/gotipe-vue-headless-example). Clone your copy and open its folder.
- To clone the original with Git, run the commands below.

```sh
git clone https://github.com/veniameen/gotipe-vue-headless-example.git
cd gotipe-vue-headless-example
```

From the project folder containing `package.json`, install the dependencies and start Vite.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev -- --host 127.0.0.1
```

Open the local address printed by Vite. To preview a production build, stop the dev server with Ctrl+C and run the following commands.

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

No account, API key, storage service or GoTipe Cloud instance is required. The lockfile pins the dependency tree.

The [GitHub Actions workflow](https://github.com/veniameen/gotipe-vue-headless-example/actions/workflows/pages.yml) builds copies at the root URL. Only `main` in `veniameen/gotipe-vue-headless-example` publishes the demo to GitHub Pages. You can run your copy without enabling Pages.

The built HTML includes the selection tip, guide and feedback links even when JavaScript
is disabled. Vue mounts the interactive editor between the introduction and footer.
The build checks the published HTML and the sources bundled for StackBlitz.

## Edit an existing Markdown file in Vue

Suppose an agent wrote a plan with a YAML header and a deadline. Can you change Friday
to Monday and keep the header, link and line endings? The toolbar demo starts from
HTML. Its `getMarkdown()` output cannot recover a file's original formatting.

For the [Vue source example](#change-the-vue-source), use Node.js and npm.
For the offline editor, extract the [Markdown ZIP](https://veniameen.github.io/gotipe-vue-headless-example/gotipe-vue-markdown.zip)
after checking its [SHA-256](https://veniameen.github.io/gotipe-vue-headless-example/gotipe-vue-markdown.zip.sha256).

### Edit a copy offline

Double-click the saved **Open.html** or the identical file in the extracted ZIP.
The file picker stays disabled on the web. The HTML source includes the license
and dependency notices in the `licenses` template.
Use a desktop browser. You can disconnect before opening it. No Node.js,
npm or terminal is needed.

1. Choose a trusted UTF-8 `.md` file up to 1 MiB. It opens as `plan.md`.
2. Edit one word. Switch to `notes.md`, then back to `plan.md`.
3. Press **Ctrl+S** (**Cmd+S** on Mac). Save `plan-copy.md` under a new
   name if the destination already exists.
4. In the same tab, choose the downloaded copy with the file picker above the
   editor. The check reads it locally and leaves your open draft alone.

For a plan with two similar tasks, tick the second one and save. **Copy matches**
means every byte agrees with the plan at download. Check the reported line
number against your original, counting the header and blank lines. If only one
line changed, all bytes outside it stayed intact. For a single tick, look for
**One byte changed** too. That means only the space or x inside one pair of brackets
changed. Check that it was the intended task. For other edits, review the whole line.
A match with **No change** means the file still contains the original text.

If the copy differs, check which download you picked. Editing the plan again
or downloading the sample notes resets the check. Save the plan again to retry.

The original stays on disk. Reloading discards both drafts. To check a newer
revision from an agent, open it in a separate tab and compare before replacing
anything. The preview has no access to later changes on disk.

Did the right edit survive reopening?
[Answer one question](https://docs.google.com/forms/d/e/1FAIpQLSd_CdryJMyw_1_iylJK2gUJvXXh-iW1sQ2OmncSuA1cu9CBGg/viewform) without signing in.
You can also sign in to reply publicly on
[GitHub](https://github.com/veniameen/gotipe/issues/2) or
[Bluesky](https://bsky.app/profile/veniameen.bsky.social/post/3n4qpw3dhqk2i).
The links in the editor open a new tab when you're online. None include your file or the result.

For a public reply, say whether you tried a sample or your own file, what you changed and
what you saw after reopening. If you got stuck, which step failed?
Leave out files, names, paths, line numbers and private text.

### Open the same editor from a terminal

If your browser restricts local HTML, use Node.js 22, 24 or 26. From the
extracted folder, run the preview with the path to your Markdown file.
This uses the bundled editor and needs no package install.

```sh
node preview.mjs "../my-plan.md"
```

Open the printed address on this computer and keep it private. Avoid following
links in the draft. The same shortcuts save `plan-copy.md` or `notes-copy.md`
depending on the active tab. Reloading restores the opening snapshot. Stop
with Ctrl+C and restart the command to read a newer revision.

[Vue integration help](https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml&title=Vue%20Markdown%20file).
This is a public form. Omit private details.

### Change the Vue source

To run the sample with two supplied notes, use Node.js 24 and npm in
`gotipe-vue-markdown`.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev -- --host 127.0.0.1
```

Open the local address printed by Vite. Installation needs registry access.
The ZIP contains the following example as `src/App.vue`.

**Test your source changes with a real plan.** Stop Vite with Ctrl+C.
After `npm ci`, you can disconnect. This command builds your edited source.
The shorter command above always uses the included build.

```sh
node scripts/plan.mjs "../my-plan.md"
```

Open the printed address on this computer. Keep it private. The example
uses the name `plan.md` for your copy. Edit one word, switch to `notes.md`
and back, then compare the quoted text with the original. Reload to discard
edits and see the initial copy. The command never writes your file. It
serves the snapshot on loopback until you stop it with Ctrl+C. Restart
the command to read a newer revision. Use trusted files and avoid following
links in a private draft.

Starting with an empty file or just a YAML header? Type `1` in the editor.
Undo should restore the original text, including blank lines. Redo, switch to
`notes.md` and back, and look for the `1` in the quoted text.

### Add the file editor to an existing Vue 3 project

If you downloaded the Markdown ZIP, it already contains this example.
To try the `App.vue` below in another project, copy all three files next to it.

- [src/MarkdownFile.vue](src/MarkdownFile.vue) reads the source once and emits each draft with its file ID.
- [src/useDraftDownload.ts](src/useDraftDownload.ts) downloads a separate copy when you supply an initial plan.
- [src/checkPlanCopy.ts](src/checkPlanCopy.ts) supplies the `PlanReview` type. The import is required even if you leave the optional `review` prop unset.

Install the same GoTipe packages as the example.

```sh
npm install @gotipe/core@0.1.7 @gotipe/markdown@0.1.4 @gotipe/vue@0.1.7
```

The Vue adapter supports Vue 3.4 and later in the 3.x line.
The parent keeps both drafts. Switching files creates a fresh editor for the selected draft.

```vue
<script setup lang="ts">
import { reactive, ref } from "vue";
import MarkdownFile from "./MarkdownFile.vue";
import { useDraftDownload } from "./useDraftDownload";
import type { PlanReview } from "./checkPlanCopy";

const props = defineProps<{ initialPlan?: string; review?: PlanReview }>();
const files = reactive<Record<string, string>>({
  "plan.md": props.initialPlan ?? "---\r\ntitle: Plan\r\n---\r\n\r\nDue Friday\r\n\r\n[Notes](notes.md)\r\n",
  "notes.md": "__Notes__\n\nDraft A\n",
});
const active = ref("plan.md");

// Only the local preview receives a file. The shortcut downloads a separate copy.
if (props.initialPlan !== undefined) {
  useDraftDownload(() => ({ id: active.value, text: files[active.value] }), props.review?.requested);
}

function remember(id: string, text: string) {
  files[id] = text;
  if (id === "plan.md") props.review?.edited();
}
</script>

<template>
  <div class="toolbar">
    <button v-for="(_, id) in files" :key="id" :aria-pressed="active === id" @click="active = id">
      {{ id }}
    </button>
  </div>
  <MarkdownFile :key="active" :file-id="active" :source="files[active]" @change="remember" />
  <pre>{{ JSON.stringify(files[active]) }}</pre>
</template>
```

1. In `plan.md`, replace `Friday` with `Monday`. The quoted text below the editor
   should change only at the deadline. The visible `\r\n` pairs show Windows line endings.
2. Open `notes.md`, append `1` to `Draft A`, then switch back. Look for Monday and
   the original link. Reopen the notes and check for `Draft A1` and the double underscores.
3. In your own app, pass the locally loaded text as `initialPlan`. Compare the returned
   text with your original before saving. Keep private documents out of online sandboxes.

Wait for your first read before mounting `App`. It uses `initialPlan` only
once. To reopen a newer revision, resolve any pending edits before mounting
`App` with a new key.

The [download shortcut](src/useDraftDownload.ts) and optional [copy check](src/checkPlanCopy.ts)
belong to this local example. The copy check runs only in the extracted HTML.
Each file gets a fresh editor and undo history through `:key`. Each edit advances
the [source snapshot](https://gotipe.com/docs/conversion/markdown/#with-an-editor).
To check a wording edit, try these two tasks in a local file.

```md
- [ ] Ship __Friday__ now
- [ ] Ship __Friday__ now
```

Replace the second Friday with Sunday. Save a copy and look for **Only line 2 changed**.
Both pairs of double underscores should still be there. Before switching files, undo
the edit and save again. The copy should match the file you opened.

If you use an input method editor (IME), try replacing the bold word in
`[03:12] Due __Friday__ at noon.` with `月曜日`. Reopen the downloaded copy.
You should see `[03:12] Due __月曜日__ at noon.` in the Markdown, including
the original brackets and both pairs of underscores. If an older copy of
`Open.html` loses the bold formatting, download the current file above.

This component uses the source positions from Markdown 0.1.4 for a checkbox or a
text edit within one exactly mapped run. If that spelling differs from the regular
output, the component checks the full document and nested block IDs on a fresh
parse. Edits across formatting boundaries or text requiring Markdown escapes can
still use the regular serializer and reformat an edited block.

The example keeps drafts in memory until a page reload. Your app handles persistence.
If an agent changes the same file, compare revisions before writing. Resolve conflicts
first, then use a new key when opening the accepted revision. Keep that key stable
while typing.

[Ask about your Vue integration](https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml&title=Vue%20Markdown%20file).
Which edit did you make, and what survived reopening? Say whether you used the
sample or your own file. Replies are public. Omit file names, private text and links.

## Building the Markdown download

After `npm run build`, run `python3 -B scripts/package-markdown.py` with Python 3.9+
to reproduce the archive. It uses the public source list and the Vue snippet above.
CI checks typing, Undo, Redo, switching files and reopening a saved copy
in a fresh extraction before installing packages, then repeats the checks
against the source build. Keep the MIT license and `NOTICES.txt` with the preview.
To run that check from a repository checkout after building, use these commands.

```sh
npm ci --prefix scripts/browser --ignore-scripts --no-audit --no-fund
scripts/browser/node_modules/.bin/playwright-core install --only-shell chromium
python3 -B scripts/package-markdown.py --browser
```

The browser check has its own lockfile. Both the ZIP and the StackBlitz project
omit its dependencies. The ZIP also omits the StackBlitz launcher, SDK and CI workflow.

## Launcher build

After Vite builds the editor, `npm run build` runs `scripts/build-stackblitz.mjs`
to generate `dist/stackblitz/`. Its explicit public-file allowlist includes the
application, exact package/lockfile, license and build/launcher sources, so the
imported copy can run `npm run build` too. It excludes dependencies, generated
output, Git metadata and local evidence; no generated file map is included in
another file map. Source text is copied byte for byte into a separate JSON asset,
never interpolated into the launcher's HTML.

The official `@stackblitz/sdk` **1.11.1** is a pinned development dependency used
only by the launcher. Its `openProject` API opens a WebContainers project from
those files, avoiding the GitHub importer; it is not part of the editor runtime.
The build copies the SDK bundle and complete MIT license to the same origin.
No StackBlitz request occurs before a visitor clicks the button. See
[dependency attribution](launcher/NOTICE.md) and the generated
[source and asset manifest](https://veniameen.github.io/gotipe-vue-headless-example/stackblitz/manifest.json).

Local build checks establish the generated payload and assets. Actual StackBlitz
startup, editing and preview updates require separate browser verification;
a generated page or a saved session URL alone does not establish those results.

## What the example demonstrates

- **Selection:** the Bold button uses `@mousedown.prevent` before `editor.chain().focus().toggleBold().run()`. Clicking the toolbar retains the selection in the document.
- **Reactive controls:** `useEditorState` reads toolbar state for Bold and disabled Undo/Redo buttons.
- **Ownership:** `useEditorStatus` creates and destroys the editor with the component; `EditorContent` mounts the document surface. The parent observes lifecycle events and never calls `destroy` itself.
- **Failure:** **Try invalid document** mounts an unregistered block type. The actual creation error appears in an alert. **Mount fresh notes** recovers through a new instance.

In the default toolbar demo, the initial `content` is HTML. `getMarkdown()` converts the current document; this example does not retain a Markdown source snapshot or promise untouched-byte preservation. Nothing is saved to a browser store or server. Remounting restores the original notes and resets undo history.

The JavaScript engine is selected explicitly. The exact Vite alias from `@gotipe/core` to `@gotipe/core/js` removes the optional WASM loading path while preserving subpaths such as `@gotipe/core/presets`. The app supplies its own toolbar and CSS.

## Validation and scope

Runtime pins are `@gotipe/core` 0.1.7, `@gotipe/markdown` 0.1.4, `@gotipe/vue` 0.1.7 and Vue 3.5.45. Build pins are Vite 8.3.8, `@vitejs/plugin-vue` 6.0.11, `vue-tsc` 3.3.14 and TypeScript 5.9.3.

On December 29, 2026, the two-file example passed strict type checking and
production builds with Vue 3.4.38, 3.5.0 and 3.5.45. The [offline browser test](scripts/browser/check-file.mjs)
uses Chromium’s composition commands to replace a bold word, checks the bytes
on disk and reopens the copy. A physical input method may behave differently.

On November 30, 2026, strict typechecking and the production build passed. Native browser checks exercised selected-word Bold, Undo/Redo, Cyrillic/emoji replacement and exact Undo, destruction after unmount, a fresh document/history after remount, and the creation error followed by recovery. Tab focus was visible; disabled history buttons were skipped. Layouts were checked at 320, 375, 768, 1024 and 1440 px without observed horizontal overflow or overlapping buttons.

Light and dark palettes were inspected. The light check used a local test fixture selecting Vite's compiled light variables; it did not test an operating-system theme transition. The November checks covered the toolbar example on the versions available at the time.

## License and attribution

This example is [MIT-licensed](LICENSE). It adapts the minimal integration pattern from the MIT [GoTipe Vue adapter](https://github.com/veniameen/gotipe/tree/main/packages/vue). GoTipe core, its Markdown dependency and the Vue adapter are MIT. Dependencies retain their own licenses.

See [GoTipe licensing](https://github.com/veniameen/gotipe/blob/main/docs-site/resources/licensing.md) for package and third-party notices.

Maintainer example, prepared with AI assistance and checked against the package source, a production build and actual browser interactions.

[Vue integration guide](https://gotipe.com/docs/frameworks/vue/) · [GoTipe source](https://github.com/veniameen/gotipe) · [Integration help](https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml)
