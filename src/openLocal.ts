import { checkPlanCopy, type PlanReview } from "./checkPlanCopy";

// In the downloaded HTML, the browser provides read-only access to one selection.
export function openLocal(input: HTMLInputElement, mount: (plan: string, review: PlanReview) => void) {
  const hint = document.getElementById("file-status");
  if (!hint) throw new Error("Missing file instructions.");
  if (location.protocol !== "file:" || window.top !== window) {
    const demo = "https://veniameen.github.io/gotipe-vue-headless-example/";
    const publishedFile = demo + "Open.html";
    // A shared file URL opens the page instead of downloading it. Only link the original release.
    if (window.top === window && location.origin + location.pathname === publishedFile) {
      const save = document.createElement("a");
      save.href = publishedFile;
      save.download = "Open.html";
      save.textContent = "Download Open.html";
      const back = document.createElement("a");
      back.href = demo + "#offline";
      back.textContent = "Vue demo";
      hint.replaceChildren(save, " from the ", back, " and open the saved file directly in your desktop browser.");
    } else {
      hint.textContent = "Download Open.html from the Vue demo and open the saved file directly in your desktop browser.";
    }
    return;
  }

  // Keep the draft in this tab, including when a link is activated by keyboard.
  function stayHere(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest("#app a")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
  window.addEventListener("click", stayHere, true);
  window.addEventListener("auxclick", stayHere, true);
  for (const name of ["dragover", "drop"]) {
    window.addEventListener(name, (event) => {
      if (event instanceof DragEvent && event.dataTransfer?.types.includes("Files")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }

  input.disabled = false;
  const choose = async () => {
    const file = input.files?.[0];
    if (!file || input.disabled) return;
    input.value = "";
    input.disabled = true;
    const limit = 1024 * 1024;
    let text: string;
    try {
      if (!/\.md$/i.test(file.name) || file.size > limit) throw new Error("Unsupported file.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.length > limit || bytes.includes(0)) throw new Error("Invalid text.");
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      hint.textContent = "Could not read the file. Choose a UTF-8 .md file up to 1 MiB.";
      input.disabled = false;
      input.focus();
      return;
    }

    input.removeEventListener("change", choose);
    hint.textContent = "Opening plan.md…";
    try {
      mount(text, checkPlanCopy(input, hint, text));
      hint.textContent = "Your file is open as plan.md. Press Ctrl+S (⌘S on Mac) to download a copy of the active draft. Reloading discards both drafts.";
    } catch {
      hint.textContent = "The editor could not open this document. Reload to try another file.";
    }
  };
  input.addEventListener("change", choose);
}
