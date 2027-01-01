"""Pack the README's Vue file example and check a clean install from the ZIP."""

from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from html import escape
import json
import os
from pathlib import Path
import re
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

DIST = Path(__file__).resolve().parents[1] / "dist"
NAME = "gotipe-vue-markdown"
INDEX = """<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Two Markdown files in Vue</title>
  </head>
  <body>
    <main spellcheck="false">
      <h1>Two Markdown files</h1>
      <p>Change Friday to Monday, switch files and come back. Reloading resets both drafts.</p>
      <div id="app"></div>
    </main>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
"""
BOOT = """import { createApp } from "vue";
import App from "./App.vue";
import "./styles.css";
import { openLocal } from "./openLocal";

const seed = document.getElementById("local-plan");
const initialPlan: unknown = seed ? JSON.parse(seed.textContent ?? "") : undefined;
if (initialPlan !== undefined && typeof initialPlan !== "string") {
  throw new Error("Expected Markdown text.");
}
seed?.remove();
const picker = document.getElementById("local-file");
if (picker instanceof HTMLInputElement) {
  openLocal(picker, (plan, review) => createApp(App, { initialPlan: plan, review }).mount("#app"));
} else {
  createApp(App, { initialPlan }).mount("#app");
}
"""
GUIDE = """# Two Markdown files in Vue

## Edit a copy offline

In the extracted `gotipe-vue-markdown` folder, double-click **Open.html**.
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

For a wording check, try changing the date after `**[guide](./guide.md)**`.
Check that the bold markers still surround the link. Undo before switching
files and save again to compare the original bytes. Edits that need escaping
or span several styles may reformat a block.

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

## Open the same editor from a terminal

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

## Run from source

The included preview is a fixed build. Use Node.js 24 and npm to edit the source.
Installation needs registry access.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev -- --host 127.0.0.1
```

Open the local address printed by Vite. Replace Friday with Monday in plan.md.
Switch to notes.md and back. In the quoted text the deadline should be the
only change. The YAML header, line endings and link should still be there.
Reloading the page resets the in-memory drafts.

## Test your changes with your own plan

Stop Vite with Ctrl+C. After installation, you can disconnect. Keep a trusted
UTF-8 Markdown file up to 1 MiB outside this folder and substitute its path.

```sh
node scripts/plan.mjs "../my-plan.md"
```

Open the printed address on this computer and keep it private. The local
server holds a snapshot in memory. In `plan.md`, edit one word, switch to
`notes.md` and return. Compare the quoted text with your original. Reloading
restores the initial snapshot. Your file stays untouched. Avoid following
links in the draft. Stop with Ctrl+C and restart to read a new version.

Starting with an empty file or just a YAML header? Type `1` in the editor.
Undo should restore the original text, including blank lines. Redo, switch to
`notes.md` and back, and look for the `1` in the quoted text.

See [App.vue](src/App.vue) for the file key and [MarkdownFile.vue](src/MarkdownFile.vue)
for the source snapshot. Keep your own data local. Compare the returned text and
check the latest revision before writing anything back to a real file.

[Integration help](https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml&title=Vue%20Markdown%20file).
Say whether you used a sample or your own file and what survived reopening.
Replies are public. Leave out paths, real file names, credentials and document content.

[Source](https://github.com/veniameen/gotipe-vue-headless-example) · [MIT](LICENSE) · [Notices](NOTICES.txt).
Prepared with AI assistance.
"""


def project(source):
    # Reuse the public launcher inputs. Never walk the working directory.
    files = {path: source[path] for path in (
        "LICENSE", "vite.config.ts", "tsconfig.json", "scripts/plan.mjs",
        "src/MarkdownFile.vue", "src/checkPlanCopy.ts", "src/openLocal.ts", "src/styles.css", "src/useDraftDownload.ts", "scripts/serve-plan.mjs",
    )}
    app, = re.findall(r"^```vue\n(.*?)^```$", source["README.md"], re.M | re.S)
    files.update({"src/App.vue": app, "src/main.ts": BOOT, "index.html": INDEX, "README.md": GUIDE})

    files["preview.mjs"] = source["scripts/preview.mjs"]
    package = json.loads(source["package.json"])
    lock = json.loads(source["package-lock.json"])
    root = lock["packages"][""]
    package["name"] = lock["name"] = root["name"] = NAME
    del package["scripts"]["postbuild"]
    del package["devDependencies"]["@stackblitz/sdk"]
    del root["devDependencies"]["@stackblitz/sdk"]
    del lock["packages"]["node_modules/@stackblitz/sdk"]
    files["package.json"] = json.dumps(package, indent=2) + "\n"
    files["package-lock.json"] = json.dumps(lock, indent=2) + "\n"
    return files


def local_html(files, license_text):
    """Keep the editor and its notices together when downloaded without the ZIP."""
    js = files["preview/assets/editor.js"]
    css = files["preview/assets/editor.css"]
    # Vue and the Markdown grammar contain literal comment markers. An opening
    # script tag after one can put the HTML parser into double-escaped mode.
    if re.search(r"</?script", js, re.I) or re.search(r"</style", css, re.I):
        raise ValueError("Unexpected HTML delimiter in an inline asset.")
    digest = b64encode(sha256(js.encode()).digest()).decode("ascii")
    policy = (
        "default-src 'none'; base-uri 'none'; form-action 'none'; "
        f"script-src 'sha256-{digest}'; style-src 'unsafe-inline'"
    )
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="{policy}" />
    <meta name="referrer" content="no-referrer" />
    <meta name="description" content="An offline GoTipe example prepared with AI assistance." />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>GoTipe · Local Markdown copy</title>
    <style>{css}</style>
    <template id="licenses">{escape(license_text, quote=False)}</template>
  </head>
  <body>
    <main spellcheck="false">
      <h1>Edit a Markdown copy</h1>
      <p id="file-status" role="status">Choose a trusted UTF-8 .md file up to 1 MiB. Your original stays on disk.</p>
      <input id="local-file" type="file" accept=".md" aria-label="Open Markdown file" aria-describedby="file-status" disabled />
      <noscript>Enable JavaScript in your browser to use the offline editor.</noscript>
      <div id="app"></div>
    </main>
    <script type="module">{js}</script>
  </body>
</html>
"""


def build_preview(root, source):
    """Build the Vue app once for both the local server and standalone file."""
    run(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=root, check=True)
    run(["npm", "run", "build", "--", "--base=./"], cwd=root, check=True)
    dist = root / "dist"
    paths = {f.relative_to(dist).as_posix() for f in dist.rglob("*") if f.is_file()}
    page = (dist / "index.html").read_text(encoding="utf-8")
    files = {}
    paths.remove("index.html")
    for ext in ("js", "css"):
        asset, = [name for name in paths if re.fullmatch(r"assets/index-[a-zA-Z0-9_-]+\." + ext, name)]
        if page.count("./" + asset) != 1:
            raise ValueError(f"Unexpected preview reference for {asset}")
        paths.remove(asset)
        name = "assets/editor." + ext
        files["preview/" + name] = (dist / asset).read_bytes().decode("utf-8")
        page = page.replace("./" + asset, "./" + name)
    if paths:
        raise ValueError(f"Unexpected production assets: {paths}")
    files["preview/index.html"] = page
    # Use the module shipped with the public build inputs, against this clean install.
    collector = root / "scripts/preview-notices.mjs"
    collector.write_bytes(source["scripts/preview-notices.mjs"].encode())
    cmd = (
        'import {previewNotices} from "./scripts/preview-notices.mjs";'
        'process.stdout.write(previewNotices(process.cwd()));'
    )
    notes = run(["node", "--input-type=module", "-e", cmd], cwd=root, capture_output=True)
    if notes.returncode:
        raise RuntimeError(notes.stderr.decode())
    files["NOTICES.txt"] = notes.stdout.decode("utf-8")
    files["Open.html"] = local_html(files, source["LICENSE"] + "\n" + files["NOTICES.txt"])
    return files


def check_preview(root, browser, prebuilt):
    env = dict(os.environ, GOTIPE_PREVIEW="1" if prebuilt else "0")
    scripts = DIST.parent / "scripts"
    run(["node", "--test", str(scripts / "check-local-preview.mjs")], cwd=root, env=env, check=True)
    if browser:
        run(["node", "--test", str(scripts / "browser/check-markdown.mjs")], cwd=root, env=env, check=True)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--browser", action="store_true", help="Test the extracted Vue app in Chromium.")
    args = parser.parse_args()
    source = json.loads((DIST / "stackblitz/files.json").read_bytes())
    files = project(source)
    with TemporaryDirectory() as tmp:
        build = Path(tmp, "build")
        for path, text in files.items():
            dest = build / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(text.encode("utf-8"))
        files.update(build_preview(build, source))
        archive = Path(tmp, NAME + ".zip")
        with ZipFile(archive, "w") as out:
            for path, text in sorted(files.items()):
                entry = ZipInfo(f"{NAME}/{path}")
                entry.create_system = 3
                entry.compress_type = ZIP_DEFLATED
                entry.external_attr = 0o100644 << 16
                out.writestr(entry, text.encode("utf-8"))

        root = Path(tmp, NAME)
        with ZipFile(archive) as check:
            check.extractall(tmp)
        for path, text in files.items():
            if (root / path).read_bytes() != text.encode("utf-8"):
                raise ValueError(f"Unexpected archive content for {path}")
        # No node_modules, package install or rebuild in the preview directory.
        check_preview(root, args.browser, prebuilt=True)
        if args.browser:
            test = DIST.parent / "scripts/browser/check-file.mjs"
            run(["node", "--test", str(test)], cwd=root, check=True)
        run(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=root, check=True)
        run(["npm", "run", "build"], cwd=root, check=True)
        check_preview(root, args.browser, prebuilt=False)

        for artifact in (archive, root / "Open.html"):
            data = artifact.read_bytes()
            digest = sha256(data).hexdigest()
            (DIST / artifact.name).write_bytes(data)
            (DIST / (artifact.name + ".sha256")).write_text(f"{digest}  {artifact.name}\n", encoding="ascii")
            print(f"Verified {artifact.name}. SHA-256 {digest}")


if __name__ == "__main__":
    main()
