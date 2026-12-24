<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { loadSite } from '../../api'
import Icon from '../../components/Icon.vue'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'
import { GROUPS, type Settings } from './schema'

const settings = ref<Settings | null>(null)
/** What the server last confirmed, so edits can be detected — and undone. */
const saved = ref('')
const saving = ref(false)
const tab = ref(GROUPS[0].id)

const group = computed(() => GROUPS.find(g => g.id === tab.value)!)
const fields = computed(() => group.value.fields.filter(f => !f.show || f.show(settings.value!)))
const dirty = computed(() => !!settings.value && JSON.stringify(settings.value) !== saved.value)
/** Marks the tabs holding unsaved edits, since only one is on screen at a time. */
const touched = computed(() => {
  if (!dirty.value) return new Set<string>()
  const was = JSON.parse(saved.value)
  return new Set(GROUPS.filter(g => g.fields.some(f => settings.value![f.key] !== was[f.key])).map(g => g.id))
})

async function load() {
  const s = await get<Settings | null>('/api/admin/settings', null)
  if (!s) return
  settings.value = s
  saved.value = JSON.stringify(s)
}
async function save() {
  saving.value = true
  const ok = await act('/api/admin/settings', 'PUT', settings.value, t('ad.saved'))
  saving.value = false
  if (!ok) return
  await load()              // the server clamps out-of-range values; show what it kept
  loadSite()                // the title, notices and upload limits are live elsewhere
}
const undo = () => { settings.value = JSON.parse(saved.value) }

// The settings form is long; losing it to a stray click or a closed tab is
// the kind of thing people only notice after the work is gone.
const warnUnsaved = (e: BeforeUnloadEvent) => { if (dirty.value) e.preventDefault() }
const mayLeave = () => !dirty.value || ask(t('ad.leaveConfirm'), t('ad.discard'), { danger: true })
onMounted(() => { load(); window.addEventListener('beforeunload', warnUnsaved) })
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnUnsaved))
onBeforeRouteLeave(mayLeave)
onBeforeRouteUpdate(mayLeave)
</script>

<template>
  <form v-if="settings" class="set" @submit.prevent="save">
    <div class="strip">
      <button v-for="g in GROUPS" :key="g.id" type="button" :class="{ on: g.id === tab }" @click="tab = g.id">
        {{ t(g.label) }}<i v-if="touched.has(g.id)" class="dot" :title="t('ad.unsaved')" />
      </button>
    </div>
    <p v-if="group.hint" class="hint intro">{{ t(group.hint) }}</p>

    <div class="grid">
      <template v-for="f in fields" :key="f.key">
        <div v-if="f.type === 'switch'" class="cell wide">
          <label class="switch"><input v-model="settings[f.key]" type="checkbox" :true-value="1" :false-value="0" /><i />{{ t(f.label) }}</label>
          <p v-if="f.hint" class="hint in">{{ t(f.hint) }}</p>
          <p v-if="f.warn && f.warnIf?.(settings)" class="note in"><Icon name="warn" />{{ t(f.warn) }}</p>
        </div>

        <div v-else class="field cell" :class="{ wide: f.wide || f.type === 'area' }">
          <label :for="f.key">{{ t(f.label) }}</label>
          <select v-if="f.type === 'select'" :id="f.key" v-model="settings[f.key]" class="select">
            <option v-for="[value, label, literal] in f.options" :key="value" :value="value">{{ literal ? label : t(label) }}</option>
          </select>
          <textarea v-else-if="f.type === 'area'" :id="f.key" v-model="settings[f.key]" class="area" rows="4" spellcheck="false" :placeholder="f.placeholder" />
          <input v-else-if="f.type === 'number'" :id="f.key" v-model.number="settings[f.key]" class="input num" type="number" :min="f.min" :max="f.max" :step="f.step" />
          <div v-else-if="f.type === 'grid9'" class="nine" role="radiogroup" :aria-label="t(f.label)">
            <label v-for="n in 9" :key="n"><input v-model="settings[f.key]" type="radio" :name="f.key" :value="n" :aria-label="t('set.wmCell', n)" /></label>
          </div>
          <input v-else :id="f.key" v-model="settings[f.key]" class="input" :type="f.type" :placeholder="f.placeholder" :autocomplete="f.type === 'password' ? 'new-password' : 'off'" />
          <span v-if="f.hint" class="hint">{{ t(f.hint) }}</span>
          <p v-if="f.warn && f.warnIf?.(settings)" class="note"><Icon name="warn" />{{ t(f.warn) }}</p>
        </div>
      </template>
    </div>

    <div class="save" :class="{ dirty }">
      <span class="grow small">{{ dirty ? t('ad.unsaved') : t('ad.savedHint') }}</span>
      <button v-if="dirty" type="button" class="btn" @click="undo">{{ t('ad.discard') }}</button>
      <button class="btn primary" :disabled="saving || !dirty">{{ saving ? t('ad.saving') : t('ad.saveAll') }}</button>
    </div>
  </form>
</template>

<style scoped>
.set { min-width: 0; }
.dot { display: inline-block; width: 6px; height: 6px; margin-left: 6px; border-radius: 50%; background: var(--warn); vertical-align: middle; }
.intro { margin-top: 18px; max-width: 76ch; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 24px; padding: 24px 0 32px; max-width: 860px; }
.wide { grid-column: 1 / -1; }
.in { margin: 6px 0 0 48px; max-width: 70ch; }
.nine { display: grid; grid-template-columns: repeat(3, 1fr); width: 176px; aspect-ratio: 16 / 9; border: 1px solid var(--line-strong); border-radius: var(--r); overflow: hidden; background: var(--sunken); }
.nine label { display: grid; place-items: center; cursor: pointer; }
.nine label:hover { background: var(--line); }
.nine input { appearance: none; width: 10px; height: 10px; margin: 0; border-radius: 3px; background: var(--line-strong); cursor: pointer; }
.nine input:checked { width: 26px; background: var(--accent); }
.save {
  position: sticky; bottom: 0; display: flex; align-items: center; gap: 10px; margin: 0 -4px; padding: 14px 4px;
  border-top: 1px solid var(--line); background: var(--bg); color: var(--ink-3);
}
.save.dirty { color: var(--warn); }
@media (max-width: 720px) { .grid { grid-template-columns: minmax(0, 1fr); } .in { margin-left: 0; } }
</style>
