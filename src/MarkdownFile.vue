<script setup lang="ts">
import { defineExtension } from "@gotipe/core";
import { FullPreset } from "@gotipe/core/presets";
import type { Block, Doc, MarkdownSnapshot, SnapshotNode } from "@gotipe/markdown";
import { fingerprint, markdownRawNodeSpec, parseMarkdown, serializeMarkdown } from "@gotipe/markdown";
import { EditorContent, useEditorStatus } from "@gotipe/vue";
import { ref } from "vue";

const props = defineProps<{ fileId: string; source: string }>();
const emit = defineEmits<{ change: [fileId: string, text: string] }>();

// One keyed mount owns one source snapshot and its undo history.
const fileId = props.fileId;
const parsed = parseMarkdown(props.source);
let snapshot = parsed.snapshot;

// The published Markdown 0.1.3 writer can reformat a whole list for one check.
// Try a one-character edit at the parser's source position. Accept it only if
// parsing it back yields the complete editor document, including nested IDs.
const capitalChecks = new Set<string>();

function matchesTree(block: Block, node: SnapshotNode, inspect?: (item: Block, range: SnapshotNode) => boolean): boolean {
  if (node.id !== block.id || node.type !== block.type || node.children.length !== block.children.length) {
    return false;
  }
  if (inspect && node.type === "todoItem" && !inspect(block, node)) return false;
  return node.children.every((child, i) => matchesTree(block.children[i], child, inspect));
}

function singleCheck(doc: Doc): MarkdownSnapshot | undefined {
  if (doc.blocks.length !== snapshot.blocks.length) return;
  const marker = /[-+*][ \t]+\[([ xX])\](?=[ \t\r\n]|$)/y;
  let edit: { offset: number; value: string } | undefined;

  for (const [i, source] of snapshot.blocks.entries()) {
    // A task can sit under an ordinary bullet or an ordered list.
    if (!source.tree.children.length) continue;
    const valid = matchesTree(doc.blocks[i], source.tree, (item, node) => {
      marker.lastIndex = source.start + node.start;
      const match = marker.exec(snapshot.text);
      const checked = item.attrs.checked;
      if (!match || marker.lastIndex > source.start + node.end || typeof checked !== "boolean") return false;
      // Undoing a clear should recover [X] as well as [x] in this draft.
      if (match[1] === "X") capitalChecks.add(item.id);
      if (checked === (match[1] !== " ")) return true;
      if (edit) return false;
      const value = checked ? (capitalChecks.has(item.id) ? "X" : "x") : " ";
      edit = { offset: marker.lastIndex - 2, value };
      return true;
    });
    if (!valid) return;
  }
  if (!edit) return;
  const text = snapshot.text.slice(0, edit.offset) + edit.value + snapshot.text.slice(edit.offset + 1);
  const next = parseMarkdown(text, { previous: snapshot }).snapshot;
  if (next.blocks.length !== doc.blocks.length) return;
  if (next.blocks.every((source, i) =>
    source.fingerprint === fingerprint(doc.blocks[i]) && matchesTree(doc.blocks[i], source.tree)
  )) return next;
}

const runtimeError = ref("");
const rawBlock = defineExtension({ name: "markdownRaw", nodes: [markdownRawNodeSpec] });
const rawMark = defineExtension({
  name: "mdRaw",
  marks: [{ name: "mdRaw", attrs: {}, rank: 90 }],
});

const { editor, error } = useEditorStatus({
  engine: "js",
  extensions: [FullPreset, rawBlock, rawMark],
  // An empty document needs the editor’s initial editable paragraph.
  ...(parsed.doc.blocks.length ? { content: parsed.doc } : {}),
  onUpdate({ editor: updated }) {
    const doc = updated.getJSON();
    const next = singleCheck(doc) ?? serializeMarkdown(doc, snapshot).snapshot;
    // Undo of the first edit must restore the opening header and blank lines.
    snapshot = !parsed.snapshot.blocks.length && !next.blocks.length
      ? parsed.snapshot
      : next;
    emit("change", fileId, snapshot.text);
  },
  host: {
    onError(failure) {
      runtimeError.value = failure.message;
    },
  },
});
</script>

<template>
  <p v-if="props.fileId !== fileId" role="alert">Use the file ID as the Vue key when switching files.</p>
  <p v-else-if="error" role="alert">Editor creation failed: {{ error.message }}</p>
  <p v-else-if="!editor" role="status">Opening file…</p>
  <template v-else>
    <p v-if="runtimeError" role="alert">Editor error: {{ runtimeError }}</p>
    <EditorContent :editor="editor" aria-label="Markdown file" />
  </template>
</template>
