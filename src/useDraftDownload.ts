import { onMounted, onUnmounted } from "vue";

// Installed by the two-file example only. The caller owns the current Markdown snapshot.
export function useDraftDownload(current: () => { id: string; text: string }) {
  function save(event: KeyboardEvent) {
    if (event.defaultPrevented || (!event.ctrlKey && !event.metaKey)
      || event.shiftKey || event.altKey || event.key.toLowerCase() !== "s") return;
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
    } finally {
      // Give the browser time to consume the URL before releasing the bytes.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  onMounted(() => window.addEventListener("keydown", save));
  onUnmounted(() => window.removeEventListener("keydown", save));
}
