<script setup lang="ts">
import { defineExtension } from "@gotipe/core";
import { FullPreset } from "@gotipe/core/presets";
import { markdownRawNodeSpec, parseMarkdown, serializeMarkdown } from "@gotipe/markdown";
import { EditorContent, useEditorStatus } from "@gotipe/vue";
import { ref } from "vue";

const props = defineProps<{ fileId: string; source: string }>();
const emit = defineEmits<{ change: [fileId: string, text: string] }>();

// One keyed mount owns one source snapshot and its undo history.
const fileId = props.fileId;
const parsed = parseMarkdown(props.source);
let snapshot = parsed.snapshot;
const runtimeError = ref("");
const rawBlock = defineExtension({ name: "markdownRaw", nodes: [markdownRawNodeSpec] });
const rawMark = defineExtension({
  name: "mdRaw",
  marks: [{ name: "mdRaw", attrs: {}, rank: 90 }],
});

const { editor, error } = useEditorStatus({
  engine: "js",
  extensions: [FullPreset, rawBlock, rawMark],
  content: parsed.doc,
  onUpdate({ editor: updated }) {
    const next = serializeMarkdown(updated.getJSON(), snapshot);
    snapshot = next.snapshot;
    emit("change", fileId, next.text);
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
