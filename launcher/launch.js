const button = document.querySelector("#launch");
const status = document.querySelector("#status");
const error = document.querySelector("#error");

if (!(button instanceof HTMLButtonElement) || !status || !error) {
  throw new Error("The launcher controls are missing.");
}

function reset() {
  button.disabled = false;
  button.removeAttribute("aria-busy");
  status.textContent = "Ready to open.";
  error.textContent = "";
  error.hidden = true;
}

async function loadFiles() {
  const response = await fetch(new URL("./files.json", import.meta.url));
  if (!response.ok) throw new Error(`The example files could not be loaded (${response.status}).`);
  const files = await response.json();
  if (
    !files || typeof files !== "object" || Array.isArray(files) ||
    typeof files["package.json"] !== "string" ||
    typeof files["src/NotesEditor.vue"] !== "string" ||
    !Object.values(files).every((content) => typeof content === "string")
  ) {
    throw new Error("The example files have an unexpected format.");
  }
  return files;
}

button.addEventListener("click", async () => {
  if (button.disabled) return;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  error.hidden = true;
  error.textContent = "";
  status.textContent = "Preparing the example…";

  try {
    const [files, { default: sdk }] = await Promise.all([
      loadFiles(),
      import("./sdk.m.js"),
    ]);
    status.textContent = "Opening StackBlitz. Installing dependencies may take a moment.";
    sdk.openProject(
      {
        title: "GoTipe Vue selection example",
        description: "MIT headless Vue example: selection, formatting, history, errors and cleanup.",
        template: "node",
        files,
      },
      { newWindow: false, openFile: "src/NotesEditor.vue", terminalHeight: 30 },
    );
  } catch (reason) {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    status.textContent = "The example did not open.";
    error.textContent = reason instanceof Error ? reason.message : "Unable to prepare StackBlitz. Please try again.";
    error.hidden = false;
    button.focus();
  }
});

// Restore the controls when returning from StackBlitz through browser history.
window.addEventListener("pageshow", reset);
