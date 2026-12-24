<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, fmtSize, fmtTime } from '../../api'
import Icon from '../../components/Icon.vue'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'
import { toast } from '../../toast'

interface BackupFile { file: string; size: number; created: string }
interface BackupStatus {
  enabled: boolean; interval_hours: number; keep: number
  total_size: number; last: string | null; next: string | null
  items: BackupFile[]
}
const data = ref<BackupStatus | null>(null)
const busy = ref(false)
const load = async () => { data.value = await get('/api/admin/backups', data.value) }
onMounted(load)

async function run() {
  busy.value = true
  const j = await act('/api/admin/backups', 'POST')
  busy.value = false
  if (j) { toast(t('bk.done', j.file)); load() }
}
async function del(b: BackupFile) {
  if (!await ask(t('bk.confirmDelete', b.file), t('c.delete'), { danger: true })) return
  if (await act(`/api/admin/backups/${b.file}`, 'DELETE', undefined, t('ad.deleted'))) load()
}
/**
 * Downloaded through fetch rather than a plain link: the endpoint needs the
 * Authorization header, which an <a download> cannot send.
 */
async function download(b: BackupFile) {
  const res = await api(`/api/admin/backups/${b.file}`).catch(() => null)
  if (!res?.ok) return toast(t('c.failed'), false)
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url; a.download = b.file
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="stack">
    <div class="panel">
      <div class="top row">
        <div class="grow">
          <h2>{{ t('bk.title') }}</h2>
          <p v-if="data" class="hint num">
            {{ data.enabled ? t('bk.scheduleOn', data.interval_hours, data.keep) : t('bk.scheduleOff') }}<template v-if="data.items.length"> · {{ fmtSize(data.total_size) }}</template>
          </p>
        </div>
        <button class="btn primary" :disabled="busy" @click="run">{{ t('bk.now') }}</button>
      </div>
      <div v-if="data && !data.items.length" class="empty"><Icon name="archive" :size="34" /><p>{{ t('bk.empty') }}</p></div>
      <ul v-else class="list">
        <li v-for="b in data?.items" :key="b.file" class="row">
          <div class="grow"><code class="mono">{{ b.file }}</code><p class="muted small num">{{ fmtTime(b.created) }} · {{ fmtSize(b.size) }}</p></div>
          <button class="btn quiet sm" @click="download(b)"><Icon name="download" :size="16" />{{ t('bk.download') }}</button>
          <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(b)"><Icon name="trash" /></button>
        </li>
      </ul>
    </div>
    <div class="hint"><p>{{ t('bk.hint') }}</p><p>{{ t('bk.restoreHint') }}</p></div>
  </div>
</template>

<style scoped>
.hint p + p { margin-top: 6px; }
.top { padding: 18px 20px; border-bottom: 1px solid var(--line); }
</style>
