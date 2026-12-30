<script setup lang="ts">
import { DefaultPreset } from "@gotipe/core/presets";
import { parseMarkdown } from "@gotipe/markdown";
import { EditorContent, useEditor, useEditorState } from "@gotipe/vue";

const source = "Ship on **Friday**.";
const editor = useEditor({
  extensions: [DefaultPreset],
  engine: "js",
  content: parseMarkdown(source).doc,
});
const markdown = useEditorState(editor, () => editor.value?.getMarkdown());
</script>

<template>
  <p>Replace Friday with Monday. Check the Markdown below.</p>
  <EditorContent :editor="editor" aria-label="Release note" />
  <pre>{{ markdown }}</pre>
</template>
