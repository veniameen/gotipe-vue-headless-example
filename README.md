# GoTipe with Vue: keep the selection when a toolbar is clicked

A small Vue 3 example using the MIT GoTipe core and Vue adapter. Select **word** in the editor, click **Bold**, and compare the document with the generated Markdown. Undo and redo the change, then unmount the editor to inspect cleanup.

[Try the live example](https://veniameen.github.io/gotipe-vue-headless-example/)
· [Edit in StackBlitz](https://veniameen.github.io/gotipe-vue-headless-example/stackblitz/)

The StackBlitz launcher opens an editable copy without a GitHub import or an account.
Edits remain temporary until you sign in to StackBlitz and fork or save the project;
they do not change this repository. The hosted launcher URL is the reusable entry
point, not the URL of an unsaved StackBlitz session.

After Bold, look for `**word**` in the generated Markdown. Did Undo remove just the four asterisks?
[Share your result on GitHub](https://github.com/veniameen/gotipe/issues/new?template=example_result.yml&title=Vue%20toolbar%20selection%20and%20Undo) if you tried it.
One sentence about the sample is enough. The report is public. Leave out private documents and credentials.

## Run

Use Node.js 20.19+ or 22.12+ as required by the pinned build tools. The recorded checks used Node.js 24.12.0.

```sh
git clone https://github.com/veniameen/gotipe-vue-headless-example.git
cd gotipe-vue-headless-example
npm ci --ignore-scripts --no-audit --no-fund
npm run dev -- --host 127.0.0.1
```

Open the local address printed by Vite. For a production build:

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

No account, API key, storage service or GoTipe Cloud instance is required. The lockfile pins the dependency tree.

The live example is built and deployed by [GitHub Actions](https://github.com/veniameen/gotipe-vue-headless-example/actions/workflows/pages.yml). Deployment uses the repository subpath; local development keeps Vite's normal root URL.

The built HTML includes the selection tip, guide and feedback links even when JavaScript
is disabled. Vue mounts the interactive editor between the introduction and footer.
The build checks the published HTML and the sources bundled for StackBlitz.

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

The initial `content` is HTML. `getMarkdown()` converts the current document; this example does not retain a Markdown source snapshot or promise untouched-byte preservation. Nothing is saved to a browser store or server. Remounting restores the original notes and resets undo history.

The JavaScript engine is selected explicitly. The exact Vite alias from `@gotipe/core` to `@gotipe/core/js` removes the optional WASM loading path while preserving subpaths such as `@gotipe/core/presets`. All styling is application-owned CSS; no ready-made GoTipe editor UI or commercial theme is included.

## Validation and scope

Runtime pins are `@gotipe/core` 0.1.6, `@gotipe/vue` 0.1.2 and Vue 3.5.45. Build pins are Vite 8.3.8, `@vitejs/plugin-vue` 6.0.11, `vue-tsc` 3.3.14 and TypeScript 5.9.3.

On November 30, 2026, strict typechecking and the production build passed. Native browser checks exercised selected-word Bold, Undo/Redo, Cyrillic/emoji replacement and exact Undo, destruction after unmount, a fresh document/history after remount, and the creation error followed by recovery. Tab focus was visible; disabled history buttons were skipped. Layouts were checked at 320, 375, 768, 1024 and 1440 px without observed horizontal overflow or overlapping buttons.

Light and dark palettes were inspected. The light check used a local test fixture selecting Vite's compiled light variables; it did not test an operating-system theme transition. These are scoped maintainer checks, not an IME or cross-browser test suite, a library CI result, or evidence of external adoption.

## License and attribution

This example is [MIT-licensed](LICENSE). It adapts the minimal integration pattern from the MIT [GoTipe Vue adapter](https://github.com/veniameen/gotipe/tree/main/packages/vue). GoTipe core, its Markdown dependency and the Vue adapter are MIT. Dependencies retain their own licenses.

GoTipe's separate ready-made editor UI and themes have [commercial licenses](https://gotipe.com/docs/resources/licensing/); they are not included here.

Maintainer example, prepared with AI assistance and checked against the package source, a production build and actual browser interactions.

[Vue integration guide](https://gotipe.com/docs/frameworks/vue/) · [GoTipe source](https://github.com/veniameen/gotipe) · [Integration help](https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml)
