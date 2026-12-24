<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { dialog } from '../dialog'
import { t } from '../i18n'

const el = ref<HTMLDialogElement>()
const text = ref('')

watch(dialog, async spec => {
  if (!spec) { el.value?.close(); return }
  text.value = spec.input?.value ?? ''
  await nextTick()
  if (!el.value?.open) el.value?.showModal()
  el.value?.querySelector<HTMLElement>('[data-first]')?.focus()
})

const cancel = () => dialog.value?.done(null)
const submit = () => dialog.value?.done(dialog.value.input ? text.value : 'ok')
</script>

<template>
  <dialog ref="el" class="dlg" @cancel.prevent="cancel" @mousedown.self="cancel">
    <form v-if="dialog" class="dlg-body" @submit.prevent="submit">
      <h2>{{ dialog.title }}</h2>
      <p v-if="dialog.body" class="muted">{{ dialog.body }}</p>
      <div v-if="dialog.input" class="field">
        <label for="dlg-input">{{ dialog.input.label }}</label>
        <input id="dlg-input" v-model="text" data-first class="input" :type="dialog.input.type || 'text'" autocomplete="off" />
        <span v-if="dialog.input.hint" class="hint">{{ dialog.input.hint }}</span>
      </div>
      <div class="dlg-ops">
        <!-- For something destructive the safe button is the one Enter lands on. -->
        <button type="button" class="btn" :data-first="dialog.danger ? '' : undefined" @click="cancel">{{ t('c.cancel') }}</button>
        <button type="submit" class="btn" :class="dialog.danger ? 'danger solid' : 'primary'"
                :data-first="!dialog.danger && !dialog.input ? '' : undefined">{{ dialog.ok }}</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.dlg {
  width: min(440px, calc(100vw - 32px)); padding: 0; border: 1px solid var(--line); border-radius: 12px;
  background: var(--surface); color: var(--ink); box-shadow: var(--shadow);
}
.dlg::backdrop { background: rgb(8 16 15 / .5); }
.dlg-body { display: grid; gap: 14px; padding: 22px 24px 20px; }
.dlg h2 { overflow-wrap: anywhere; }
.dlg-ops { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
</style>
