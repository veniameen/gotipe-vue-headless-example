<script setup lang="ts">
import type { GoTipeEditor } from "@gotipe/core";
import { DefaultPreset } from "@gotipe/core/presets";
import { EditorContent, useEditorState, useEditorStatus } from "@gotipe/vue";
import { ref } from "vue";

const props = defineProps<{ invalidFixture: boolean }>();
const emit = defineEmits<{
  created: [editor: GoTipeEditor];
  destroyed: [];
  failed: [message: string];
}>();
const markdown = ref("");
const runtimeError = ref("");

const { editor, error } = useEditorStatus({
  extensions: [DefaultPreset],
  engine: "js",
  content: props.invalidFixture
    ? {
        version: 1,
        blocks: [{ id: "invalid", type: "unregisteredBlock", attrs: {}, content: [], children: [] }],
      }
    : "<h2>Notes</h2><p>Select this word and press Bold.</p><p>Café — Привет 😀.</p>",
  onCreate({ editor: created }) {
    markdown.value = created.getMarkdown();
    emit("created", created);
  },
  onUpdate({ editor: updated }) {
    markdown.value = updated.getMarkdown();
  },
  onDestroy() {
    emit("destroyed");
  },
  onError(failure) {
    emit("failed", failure.message);
  },
  host: {
    onError(failure) {
      runtimeError.value = failure.message;
    },
  },
});

const toolbar = useEditorState(editor, (state) => state.toolbar);

function toggleBold() {
  editor.value?.chain().focus().toggleBold().run();
}

function undo() {
  editor.value?.chain().focus().undo().run();
}

function redo() {
  editor.value?.chain().focus().redo().run();
}
</script>

<template>
  <section aria-label="Editor example">
    <p v-if="error" role="alert">Editor creation failed: {{ error.message }}</p>
    <p v-else-if="!editor" role="status">Creating editor…</p>
    <template v-else>
      <div class="toolbar" role="group" aria-label="Formatting and history">
        <button
          type="button"
          :aria-pressed="toolbar?.activeMarks.includes('bold') ?? false"
          @mousedown.prevent
          @click="toggleBold"
        >
          Bold
        </button>
        <button type="button" :disabled="!toolbar?.canUndo" @mousedown.prevent @click="undo">
          Undo
        </button>
        <button type="button" :disabled="!toolbar?.canRedo" @mousedown.prevent @click="redo">
          Redo
        </button>
      </div>
      <p v-if="runtimeError" role="alert">Editor error: {{ runtimeError }}</p>
      <EditorContent :editor="editor" aria-label="Notes" />
      <h2>Generated Markdown</h2>
      <p>This is a conversion of the current document. Nothing is saved to a server.</p>
      <pre aria-label="Generated Markdown"><code>{{ markdown }}</code></pre>
    </template>
  </section>
</template>
