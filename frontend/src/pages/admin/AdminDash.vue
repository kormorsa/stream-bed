<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fmtSize, fmtTime } from '../../api'
import DayBars, { type DayStat } from '../../components/DayBars.vue'
import Icon from '../../components/Icon.vue'
import { t, tLog } from '../../i18n'
import { get } from '../../remote'

interface AdminStats {
  total: number; totalSize: number; views: number; users: number; banned: number
  recycled: number; todayUploads: number
  disk?: { free: number; total: number } | null
  byDay: DayStat[]
  topIps: { ip: string; region: string; c: number }[]
}
interface Job { id: string; name: string; type: string; status: string; msg: string; created: string }

const stats = ref<AdminStats | null>(null)
const jobs = ref<Job[]>([])
const ffmpeg = ref(true)
const warnGb = ref(0)

/** Turns red at the same point the server raises storage.low. */
const diskLow = computed(() => {
  const d = stats.value?.disk
  return !!d && warnGb.value > 0 && d.free < warnGb.value * 1024 ** 3
})

onMounted(async () => {
  const [s, j, c, conf] = await Promise.all([
    get<AdminStats | null>('/api/admin/stats', null),
    get<Job[]>('/api/admin/jobs', []),
    get('/api/admin/check', { ffmpeg: true }),
    get('/api/admin/settings', { disk_warn_gb: 0 }),
  ])
  stats.value = s
  jobs.value = j
  ffmpeg.value = c.ffmpeg
  warnGb.value = Number(conf.disk_warn_gb) || 0
})

const JOB_TAG: Record<string, string> = { done: 'ok', failed: 'bad' }
</script>

<template>
  <div class="stack">
    <div v-if="!ffmpeg" class="note"><Icon name="warn" />{{ t('ad.noFfmpeg') }}</div>

    <template v-if="stats">
      <dl class="panel figures num">
        <div><dt>{{ t('ad.statVideos') }}</dt><dd>{{ stats.total }}</dd></div>
        <div><dt>{{ t('ad.statToday') }}</dt><dd>{{ stats.todayUploads }}</dd></div>
        <div><dt>{{ t('ad.statPlays') }}</dt><dd>{{ stats.views }}</dd></div>
        <div><dt>{{ t('ad.statUsers') }}</dt><dd>{{ stats.users }}</dd></div>
        <div><dt>{{ t('ad.statBanned') }}</dt><dd>{{ stats.banned }}</dd></div>
        <div><dt>{{ t('ad.statStorage') }}</dt><dd>{{ fmtSize(stats.totalSize) }}</dd></div>
        <div v-if="stats.disk" class="disk"><dt>{{ t('ad.diskLeft') }}</dt>
          <dd :class="{ low: diskLow }">{{ fmtSize(stats.disk.free) }} <small>/ {{ fmtSize(stats.disk.total) }}</small></dd></div>
      </dl>

      <section class="panel pad">
        <h2>{{ t('st.last14') }}</h2>
        <DayBars :by-day="stats.byDay" />
      </section>
    </template>

    <section class="panel">
      <h2 class="cap">{{ t('ad.queue') }}</h2>
      <p v-if="!jobs.length" class="none">{{ t('ad.noJobs') }}</p>
      <div v-else class="table-wrap scroll">
        <table class="tbl">
          <thead><tr><th>{{ t('ad.file') }}</th><th>{{ t('ad.status') }}</th><th class="hide-m">{{ t('ad.info') }}</th><th class="r">{{ t('ad.time') }}</th></tr></thead>
          <tbody>
            <tr v-for="j in jobs" :key="j.id">
              <td class="mono">{{ j.name }}</td>
              <td><span class="tag" :class="JOB_TAG[j.status] || 'warn'">{{ t('job.' + j.status) }}</span></td>
              <td class="muted hide-m">{{ tLog(j.msg) }}</td><td class="muted small num r">{{ fmtTime(j.created) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <h2 class="cap">{{ t('ad.topIps') }}</h2>
      <p v-if="!stats?.topIps.length" class="none">{{ t('ad.noUploadsToday') }}</p>
      <table v-else class="tbl">
        <thead><tr><th>IP</th><th>{{ t('ad.region') }}</th><th class="r">{{ t('ad.count') }}</th></tr></thead>
        <tbody><tr v-for="r in stats.topIps" :key="r.ip"><td class="mono">{{ r.ip }}</td><td>{{ r.region || '—' }}</td><td class="r num">{{ r.c }}</td></tr></tbody>
      </table>
    </section>
  </div>
</template>

<style scoped>
.figures { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.disk { grid-column: span 2; }
@media (max-width: 720px) { .figures { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.cap { padding: 16px 20px 8px; }
.none { padding: 0 20px 18px; color: var(--ink-3); font-size: 14px; }
.scroll { max-height: 420px; overflow-y: auto; }
.low { color: var(--bad); }
</style>
