// The viewer can verify only the copy explicitly selected by the reader.
// Nothing here reports a completed download, writes a file or replaces the draft.
export interface PlanReview {
  requested(id: string, text: string): void;
  edited(): void;
}

function describeChange(original: string, copy: string): string {
  if (original === copy) return "No change from the opening file.";
  let start = 0;
  let line = 1;
  while (start < original.length && original[start] === copy[start]) {
    const ch = original[start];
    if (ch === "\n" || (ch === "\r" && original[start + 1] !== "\n")) line++;
    start++;
  }
  let a = original.length;
  let b = copy.length;
  while (a > start && b > start && original[a - 1] === copy[b - 1]) {
    a--;
    b--;
  }
  if (/[\r\n]/.test(original.slice(start, a)) || /[\r\n]/.test(copy.slice(start, b))) {
    return "Review the line breaks or changes across lines before replacing anything.";
  }
  const summary = "Only line " + line + " changed. ";
  if (a === start + 1 && b === a && original[start - 1] === "[" && original[a] === "]") {
    const from = original[start];
    const to = copy[start];
    if ((from === " " && /[xX]/.test(to)) || (to === " " && /[xX]/.test(from))) {
      return summary + "One byte changed from [" + from + "] to [" + to + "]. Check that it is the task you meant.";
    }
  }
  return summary + "Check the whole line before replacing anything.";
}

// Do not put the file, its path or the result in any feedback link.
const destinations = {
  "Answer one question": "https://docs.google.com/forms/d/e/1FAIpQLSd_CdryJMyw_1_iylJK2gUJvXXh-iW1sQ2OmncSuA1cu9CBGg/viewform",
  GitHub: "https://github.com/veniameen/gotipe/issues/2",
  Bluesky: "https://bsky.app/profile/veniameen.bsky.social/post/3n4qpw3dhqk2i",
};

function replyLink(name: keyof typeof destinations) {
  const link = document.createElement("a");
  link.href = destinations[name];
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = name;
  return link;
}

export function checkPlanCopy(input: HTMLInputElement, hint: HTMLElement, original: string): PlanReview {
  input.setAttribute("aria-label", "Check saved plan copy");
  input.disabled = true;
  const prompt = "In plan.md, press Ctrl+S (⌘S on Mac) to download a copy. Reloading discards edits.";
  const retry = "Choose the downloaded plan copy to check it here.";
  let current: { bytes: Uint8Array; text: string } | undefined;

  input.addEventListener("change", async () => {
    const target = current;
    const file = input.files?.[0];
    input.value = "";
    if (!target || !file || input.disabled) return;
    input.disabled = true;
    hint.textContent = "Checking the selected copy on this device…";
    let verdict: string;
    try {
      // Check the expected size first. A valid edit may take a 1 MiB file over the input limit.
      const bytes = file.size === target.bytes.length ? new Uint8Array(await file.arrayBuffer()) : null;
      const equal = bytes && bytes.length === target.bytes.length &&
        bytes.every((value, i) => value === target.bytes[i]);
      verdict = equal
        ? "Copy matches the plan at download. " + describeChange(original, target.text)
        : "This file does not match the last plan download. " + retry;
    } catch {
      verdict = "Could not read the selected copy. " + retry;
    }
    // A later save, another edit or downloading notes cancels this comparison.
    if (current !== target) return;
    input.disabled = false;
    hint.replaceChildren(
      verdict + " ", replyLink("Answer one question"), " without signing in. Sign in to reply publicly on ",
      replyLink("GitHub"), " or ", replyLink("Bluesky"), " (new tab). Leave out file details.",
    );
  });

  function reset(message: string) {
    current = undefined;
    input.disabled = true;
    hint.textContent = message;
  }

  return {
    requested(id, text) {
      if (id !== "plan.md") {
        reset("You chose notes.md. " + prompt);
        return;
      }
      const bytes = new TextEncoder().encode(text);
      if (new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes) !== text) {
        reset("The draft contains incomplete Unicode. Check it before saving again.");
        return;
      }
      current = { bytes, text };
      hint.textContent = retry + " It will not replace your draft.";
      input.disabled = false;
    },
    edited() {
      if (current) reset("The plan changed. " + prompt);
    },
  };
}
