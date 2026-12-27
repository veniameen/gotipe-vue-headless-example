import { onMounted, onUnmounted } from "vue";

// Installed by the two-file example only. The caller owns the current Markdown snapshot.
export function useDraftDownload(
  current: () => { id: string; text: string },
  requested?: (id: string, text: string) => void,
) {
  function save(event: KeyboardEvent) {
    const saveKey = event.key.toLowerCase() === "s" ||
      (event.code === "KeyS" && /^\p{Letter}$/u.test(event.key) && !/\p{Script=Latin}/u.test(event.key));
    if (event.defaultPrevented || (!event.ctrlKey && !event.metaKey)
      || event.shiftKey || event.altKey || !saveKey) return;
    event.preventDefault();
    if (event.repeat || event.isComposing) return;
    const root = document.getElementById("app");
    if (!root?.querySelector('[contenteditable="true"]') || root.querySelector('[role="alert"]')) return;

    const { id, text } = current();
    const link = document.createElement("a");
    link.download = id === "plan.md" ? "plan-copy.md" : "notes-copy.md";
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    link.href = url;
    try {
      link.click();
      requested?.(id, text);
    } finally {
      // Give the browser time to consume the URL before releasing the bytes.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  onMounted(() => window.addEventListener("keydown", save));
  onUnmounted(() => window.removeEventListener("keydown", save));
}
