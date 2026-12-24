<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fmtSize, fmtTime } from '../../api'
import AppPager from '../../components/AppPager.vue'
import Icon from '../../components/Icon.vue'
import { t, tLog } from '../../i18n'
import { onSettled, usePaged } from '../../remote'

interface Log { id: number; time: string; ip: string; region: string; username: string; name: string; orig: string; size: number; status: string; msg: string }
const ip = ref('')
const { items, total, page, loading, load, restart, size } = usePaged<Log>(30, () => `/api/admin/logs?ip=${encodeURIComponent(ip.value)}`)
onSettled(ip, restart)
onMounted(load)

const LOOK: Record<string, [string, string]> = { ok: ['ok', 'log.ok'], banned: ['bad', 'log.banned'], rejected: ['warn', 'log.rejected'] }
</script>

<template>
  <div>
    <div class="toolbar">
      <label class="search"><Icon name="search" :size="16" /><input v-model="ip" class="input" type="search" :placeholder="t('ad.filterByIp')" :aria-label="t('ad.filterByIp')" /></label>
    </div>
    <div class="panel">
      <div v-if="!items.length && !loading" class="empty"><Icon name="list" :size="34" /><p>{{ t('ad.noRecords') }}</p></div>
      <div v-else class="table-wrap">
        <table class="tbl">
          <thead><tr><th>{{ t('ad.time') }}</th><th>{{ t('ad.file') }}</th><th>{{ t('ad.result') }}</th><th class="hide-m">{{ t('ad.user') }}</th><th>IP</th></tr></thead>
          <tbody>
            <tr v-for="l in items" :key="l.id">
              <td class="muted small num nowrap">{{ fmtTime(l.time) }}</td>
              <td class="name"><div class="clip" :title="l.orig || l.name">{{ l.orig || l.name || '—' }}</div><span v-if="l.size" class="muted small num">{{ fmtSize(l.size) }}</span></td>
              <td><span class="tag" :class="(LOOK[l.status] || ['warn'])[0]">{{ LOOK[l.status] ? t(LOOK[l.status][1]) : l.status }}</span><div v-if="l.msg" class="muted small">{{ tLog(l.msg) }}</div></td>
              <td class="hide-m">{{ l.username || t('ad.guest') }}</td>
              <td><span class="mono">{{ l.ip }}</span><div v-if="l.region" class="muted small">{{ l.region }}</div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <AppPager v-model="page" :total="total" :size="size" />
  </div>
</template>

<style scoped>
.nowrap { white-space: nowrap; }
</style>
