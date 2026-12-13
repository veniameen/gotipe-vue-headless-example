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
</template>
