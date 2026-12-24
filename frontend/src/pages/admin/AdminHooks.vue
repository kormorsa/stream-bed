<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { fmtTime } from '../../api'
import Icon from '../../components/Icon.vue'
import { copyText } from '../../clipboard'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'
import { toast } from '../../toast'

interface Hook {
  id: number; url: string; secret: string; events: string; status: string
  note: string; failures: number; last_at: number; last_code: number; created: string
}
interface HookLog { id: number; hook_id: number; event: string; code: number; attempts: number; ok: number; msg: string; time: number }
const hooks = ref<Hook[]>([])
const events = ref<string[]>([])
const log = ref<HookLog[]>([])
const form = reactive({ url: '', events: [] as string[], note: '' })
const testing = ref(0)

async function load() {
  const [h, l] = await Promise.all([
    get('/api/admin/webhooks', { items: hooks.value, events: events.value }),
    get('/api/admin/webhooks/log?size=30', { items: log.value }),
  ])
  hooks.value = h.items; events.value = h.events; log.value = l.items
}
onMounted(load)

async function create() {
  if (!await act('/api/admin/webhooks', 'POST', { ...form, events: form.events.join(',') }, t('ad.added'))) return
  Object.assign(form, { url: '', events: [], note: '' })
  load()
}
async function toggle(h: Hook) {
  const status = h.status === 'active' ? 'disabled' : 'active'
  if (await act(`/api/admin/webhooks/${h.id}`, 'PATCH', { status }, t(status === 'active' ? 'ad.enabled' : 'ad.disabled'))) load()
}
async function del(h: Hook) {
  if (!await ask(t('hook.confirmDelete', h.url), t('c.delete'), { danger: true })) return
  if (await act(`/api/admin/webhooks/${h.id}`, 'DELETE', undefined, t('ad.deleted'))) load()
}
async function test(h: Hook) {
  testing.value = h.id
  const j = await act(`/api/admin/webhooks/${h.id}/test`, 'POST')
  testing.value = 0
  if (j) toast(j.ok ? t('hook.testOk', j.code) : t('hook.testFailed', j.code || '—', j.msg || ''), j.ok)
  load()
}
</script>

<template>
  <div class="stack">
    <form class="panel pad stack" @submit.prevent="create">
      <div><h2>{{ t('hook.add') }}</h2><p class="hint">{{ t('hook.desc') }}</p></div>
      <div class="fields">
        <div class="field"><label for="hu">{{ t('hook.url') }}</label><input id="hu" v-model="form.url" class="input" type="url" placeholder="https://example.com/hooks/vidhub" required /></div>
        <div class="field"><label for="hn">{{ t('ad.note') }}</label><input id="hn" v-model="form.note" class="input" /></div>
      </div>
      <fieldset class="events">
        <legend class="label">{{ t('hook.events') }} <span class="hint">{{ t('hook.eventsHint') }}</span></legend>
        <label v-for="e in events" :key="e"><input v-model="form.events" type="checkbox" class="check" :value="e" /><span>{{ t('ev.' + e) }}<code class="mono muted">{{ e }}</code></span></label>
      </fieldset>
      <p class="hint">{{ t('hook.signHint') }}</p>
      <div><button class="btn primary">{{ t('ad.add') }}</button></div>
    </form>

    <div class="panel">
      <div v-if="!hooks.length" class="empty"><Icon name="hook" :size="34" /><p>{{ t('hook.none') }}</p></div>
      <ul v-else class="list">
        <li v-for="h in hooks" :key="h.id" class="row">
          <div class="grow hook">
            <div class="row"><code class="mono">{{ h.url }}</code>
              <span class="tag" :class="h.status === 'active' ? 'ok' : 'bad'">{{ t(h.status === 'active' ? 'ad.active' : 'ad.inactive') }}</span>
              <span v-if="h.failures" class="tag bad">{{ t('hook.failures', h.failures) }}</span></div>
            <p class="muted small num"><template v-if="h.note">{{ h.note }} · </template>{{ h.events ? h.events.split(',').join(', ') : t('hook.allEvents') }}<template v-if="h.last_at"> · {{ t('hook.lastAt', fmtTime(h.last_at), h.last_code || '—') }}</template></p>
          </div>
          <div class="ops">
            <button class="btn sm" :disabled="testing === h.id" @click="test(h)">{{ t('hook.test') }}</button>
            <button class="btn quiet sm" @click="copyText(h.secret)">{{ t('hook.copySecret') }}</button>
            <button class="btn quiet sm" @click="toggle(h)">{{ t(h.status === 'active' ? 'ad.disable' : 'ad.enable') }}</button>
            <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(h)"><Icon name="trash" /></button>
          </div>
        </li>
      </ul>
    </div>

    <section class="panel">
      <h2 class="cap">{{ t('hook.log') }}</h2>
      <p v-if="!log.length" class="none">{{ t('hook.noLog') }}</p>
      <div v-else class="table-wrap">
        <table class="tbl">
          <thead><tr><th>{{ t('ad.time') }}</th><th>{{ t('hook.eventCol') }}</th><th>{{ t('ad.status') }}</th><th class="r">{{ t('hook.attempts') }}</th><th>{{ t('ad.info') }}</th></tr></thead>
          <tbody>
            <tr v-for="l in log" :key="l.id">
              <td class="muted small num">{{ fmtTime(l.time) }}</td><td class="mono">{{ l.event }}</td>
              <td><span class="tag" :class="l.ok ? 'ok' : 'bad'">{{ l.code || t('hook.noReply') }}</span></td><td class="r num">{{ l.attempts }}</td><td class="muted">{{ l.msg }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.events { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); gap: 12px 20px; margin: 0; padding: 0; border: 0; }
.events legend { margin-bottom: 10px; padding: 0; }
.events label { display: flex; gap: 10px; font-size: 14px; cursor: pointer; }
.events .check { margin-top: 2px; flex: none; }
.events code { display: block; font-size: 12px; }
.hook { flex: 1 1 320px; }
.cap { padding: 16px 20px 8px; }
.none { padding: 0 20px 18px; color: var(--ink-3); font-size: 14px; }
</style>
