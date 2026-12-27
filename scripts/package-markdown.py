"""Pack the README's Vue file example and check a clean install from the ZIP."""

from argparse import ArgumentParser
from hashlib import sha256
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
    <main>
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

const seed = document.getElementById("local-plan");
const initialPlan: unknown = seed ? JSON.parse(seed.textContent ?? "") : undefined;
if (initialPlan !== undefined && typeof initialPlan !== "string") {
  throw new Error("Expected Markdown text.");
}
seed?.remove();
createApp(App, { initialPlan }).mount("#app");
"""
GUIDE = """# Two Markdown files in Vue

## Edit a copy offline

With Node.js 22, 24 or 26, you can disconnect now. From the extracted
`gotipe-vue-markdown` folder, run this command with the path to a trusted
UTF-8 Markdown file up to 1 MiB. Keep the file outside the project.

```sh
node preview.mjs "../my-plan.md"
```

Open the printed address on this computer. Keep it private. Avoid following
links in the draft. The preview holds a snapshot in memory until you stop
the server with Ctrl+C.

1. In `plan.md`, change one word. Switch to `notes.md`, then back.
2. Check the quoted Markdown below the editor. Press **Ctrl+S** (**Cmd+S**
   on macOS) to download the active draft as `plan-copy.md`. Pick a new file.
   The same shortcut in the notes tab downloads `notes-copy.md`.
3. Reopen the downloaded file in your text editor and compare it with the
   original. Did only that word change? Check the header, links and line endings.

Reloading the page discards edits. Restart the command to read a newer file.
The preview cannot see an agent's later edits. Compare both revisions before
using a copy. The browser manages downloads. Check where it saved the file.

[What survived reopening in your project?](https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml&title=Vue%20Markdown%20file)
You can also tell us where you got stuck. GitHub replies are public. Leave
out file names, paths, links, private text and customer information.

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
        "src/MarkdownFile.vue", "src/styles.css", "src/useDraftDownload.ts", "scripts/serve-plan.mjs",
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


def build_preview(root, source):
    """Build the same app as the source ZIP. Ship only its three static browser assets."""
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
        run(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=root, check=True)
        run(["npm", "run", "build"], cwd=root, check=True)
        check_preview(root, args.browser, prebuilt=False)

        data = archive.read_bytes()
        digest = sha256(data).hexdigest()
        (DIST / archive.name).write_bytes(data)
        (DIST / (archive.name + ".sha256")).write_text(f"{digest}  {archive.name}\n", encoding="ascii")
        print(f"Verified {len(files)} Markdown example files. SHA-256 {digest}")


if __name__ == "__main__":
    main()
