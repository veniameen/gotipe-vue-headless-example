<script setup lang="ts">
import type { GoTipeEditor } from "@gotipe/core";
import { nextTick, ref, shallowRef } from "vue";
import NotesEditor from "./NotesEditor.vue";

const mounted = ref(true);
const changing = ref(false);
const invalidFixture = ref(false);
const current = shallowRef<GoTipeEditor | null>(null);
const createdCount = ref(0);
const destroyCount = ref(0);
const previousDestroyed = ref<boolean | null>(null);
const failure = ref("");

function created(editor: GoTipeEditor) {
  current.value = editor;
  createdCount.value += 1;
}

async function replaceEditor(next: "unmount" | "notes" | "invalid") {
  if (changing.value) return;
  changing.value = true;
  const retiring = current.value;
  current.value = null;
  mounted.value = false;
  await nextTick();
  if (retiring) previousDestroyed.value = retiring.isDestroyed;
  failure.value = "";
  if (next !== "unmount") {
    invalidFixture.value = next === "invalid";
    mounted.value = true;
  }
  changing.value = false;
}
</script>

<template>
  <main>
    <header>
      <p>GoTipe · Vue 3 example</p>
      <h1>A toolbar that keeps the selection</h1>
      <p>Select <strong>word</strong> in the editable paragraph, then click Bold. Try Undo and Redo.</p>
      <p>
        The button uses <code>@mousedown.prevent</code> and
        <code>editor.chain().focus().toggleBold().run()</code>.
      </p>
    </header>

    <NotesEditor
      v-if="mounted"
      :invalid-fixture="invalidFixture"
      @created="created"
      @destroyed="destroyCount += 1"
      @failed="failure = $event"
    />
    <p v-else role="status">Editor unmounted. Mount it again to start with the original notes.</p>

    <section aria-labelledby="lifecycle-title">
      <h2 id="lifecycle-title">Mount and cleanup</h2>
      <p>
        The composable creates the editor on mount and destroys it on unmount.
        Remounting starts a new document and a new undo history.
      </p>
      <div class="toolbar" role="group" aria-label="Editor lifecycle">
        <button type="button" :disabled="changing || !mounted" @click="replaceEditor('unmount')">
          Unmount editor
        </button>
        <button type="button" :disabled="changing" @click="replaceEditor('notes')">Mount fresh notes</button>
        <button type="button" :disabled="changing" @click="replaceEditor('invalid')">Try invalid document</button>
      </div>
      <p aria-live="polite" class="lifecycle-result">
        Created: {{ createdCount }}. Destroy events: {{ destroyCount }}.
        Previous editor destroyed: {{ previousDestroyed === null ? 'not checked yet' : previousDestroyed ? 'yes' : 'no' }}.
      </p>
      <p v-if="failure && invalidFixture">The invalid fixture has an unregistered block type. Mount fresh notes to recover.</p>
    </section>

    <footer>
      <p>
        This example uses the MIT-licensed GoTipe core and Vue adapter, with application-owned styles.
        GoTipe's separate ready-made editor UI and themes use commercial licenses.
      </p>
      <p>
        <a href="https://gotipe.com/docs/frameworks/vue/">Vue integration guide</a>
        · <a href="https://gotipe.com/docs/resources/licensing/">Licensing</a>
        · <a href="https://github.com/veniameen/gotipe/issues/new?template=integration_help.yml">Integration help</a>
        · <a href="https://github.com/veniameen/gotipe/issues/new?template=example_result.yml&amp;title=Vue%20toolbar%20selection%20and%20Undo" target="_blank" rel="noopener noreferrer">Share your result publicly on GitHub</a>
      </p>
      <p>Maintainer example. Prepared with AI assistance; validation is recorded in the accompanying README.</p>
    </footer>
  </main>
</template>
