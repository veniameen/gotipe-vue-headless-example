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
let previous = parsed.doc;

// Keep the spelling of a checked marker through a clear and its undo.
const capitalChecks = new Set<string>();

function matchesTree(block: Block, node: SnapshotNode, inspect?: (item: Block, range: SnapshotNode) => boolean): boolean {
  if (node.id !== block.id || node.type !== block.type || node.children.length !== block.children.length) {
    return false;
  }
  if (inspect && node.type === "todoItem" && !inspect(block, node)) return false;
  return node.children.every((child, i) => matchesTree(block.children[i], child, inspect));
}

function matchesDocument(doc: Doc, candidate: MarkdownSnapshot): boolean {
  return candidate.blocks.length === doc.blocks.length && candidate.blocks.every((source, i) =>
    source.fingerprint === fingerprint(doc.blocks[i]) && matchesTree(doc.blocks[i], source.tree)
  );
}

// Accept a different spelling only when it parses back to the same document,
// including the marks, attributes and IDs of every nested block.
function checkedEdit(
  doc: Doc, from: number, to: number, value: string, written?: MarkdownSnapshot,
): MarkdownSnapshot | undefined {
  const text = snapshot.text.slice(0, from) + value + snapshot.text.slice(to);
  // Most ordinary typing already produces this exact source. Skip the extra parse.
  if (text === written?.text) return written;
  const next = parseMarkdown(text, { previous: snapshot }).snapshot;
  if (matchesDocument(doc, next)) return next;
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
  return checkedEdit(doc, edit.offset, edit.offset + 1, edit.value);
}

// Find the changed text by block ID. The same word can occur in two tasks,
// a link label and its destination, all within one source block.
function changedText(before: Block, after: Block): { id: string; old: string; text: string } | undefined {
  if (before.id !== after.id || before.children.length !== after.children.length) return;
  if (Array.isArray(before.content) && Array.isArray(after.content)) {
    const old = before.content.map(span => span.text).join("");
    const text = after.content.map(span => span.text).join("");
    if (text !== old) return { id: before.id, old, text };
  }
  for (const [i, child] of before.children.entries()) {
    const edit = changedText(child, after.children[i]);
    if (edit) return edit;
  }
}

function singleText(doc: Doc, written: MarkdownSnapshot): MarkdownSnapshot | undefined {
  if (doc.blocks.length !== snapshot.blocks.length || previous.blocks.length !== doc.blocks.length) return;
  for (const [i, source] of snapshot.blocks.entries()) {
    const edit = changedText(previous.blocks[i], doc.blocks[i]);
    if (!edit) continue;
    const { id, old, text } = edit;
    let from = 0;
    while (from < old.length && old[from] === text[from]) from++;
    let oldEnd = old.length;
    let newEnd = text.length;
    while (oldEnd > from && newEnd > from && old[oldEnd - 1] === text[newEnd - 1]) {
      oldEnd--;
      newEnd--;
    }
    const value = text.slice(from, newEnd);
    if (/[\r\n]/.test(value)) return;
    // At a mark boundary an insertion can belong to either neighboring run.
    // The full parse below also rejects any accidental Markdown syntax.
    for (const segment of source.segments) {
      if (!segment.exact || segment.blockId !== id || from < segment.textFrom || oldEnd > segment.textTo) continue;
      const start = source.start + segment.mdFrom + from - segment.textFrom;
      const end = start + oldEnd - from;
      if (snapshot.text.slice(start, end) !== old.slice(from, oldEnd)) continue;
      const next = checkedEdit(doc, start, end, value, written);
      if (next) return next;
    }
    return;
  }
}

function writeDraft(doc: Doc): MarkdownSnapshot {
  // A full undo can recover the opening bytes even after a fallback save.
  if (matchesDocument(doc, parsed.snapshot)) return parsed.snapshot;
  const check = singleCheck(doc);
  if (check) return check;
  const written = serializeMarkdown(doc, snapshot).snapshot;
  // A file with just front matter opens with a synthetic empty paragraph.
  if (!parsed.snapshot.blocks.length && !written.blocks.length) return parsed.snapshot;
  return singleText(doc, written) ?? written;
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
    snapshot = writeDraft(doc);
    previous = doc;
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
