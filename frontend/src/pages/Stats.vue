<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { api, ensureSite, fmtSize, state } from '../api'
import DayBars, { type DayStat } from '../components/DayBars.vue'
import Icon from '../components/Icon.vue'
import { locale, t } from '../i18n'

interface Stats {
  scope: 'site' | 'own'
  total: number; totalSize: number; views: number; byDay: DayStat[]
}

const data = ref<Stats | null>(null)
const errKey = ref('')
/** Site-wide totals vs. just this account's — the labels have to say which. */
const isOwn = computed(() => data.value?.scope === 'own')
const todayCount = computed(() => {
  const iso = new Date().toISOString().slice(0, 10)
  return data.value?.byDay.find(d => d.date === iso)?.count ?? 0
})

async function load() {
  errKey.value = ''
  try {
    const res = await api('/api/stats')
    if (!res.ok) {
      errKey.value = res.status > 403 ? 'st.loadFailed' : state.me ? 'st.closed' : 'st.loginRequired'
      data.value = null
      return
    }
    data.value = await res.json()
  } catch { errKey.value = 'st.loadFailed' }
}

watch(locale, load)
onMounted(async () => { await ensureSite(); load() })
</script>

<template>
  <div class="page-head">
    <h1>{{ isOwn ? t('st.titleOwn') : t('st.title') }}</h1>
    <span v-if="data" class="tag accent">{{ isOwn ? t('st.scopeOwn') : t('st.scopeSite') }}</span>
  </div>

  <div v-if="errKey" class="empty">
    <Icon name="chart" :size="34" />
    <p>{{ t(errKey) }}</p>
    <RouterLink v-if="!state.me" class="btn" to="/login">{{ t('nav.login') }}</RouterLink>
  </div>

  <div v-else-if="data" class="stack">
    <dl class="panel figures num">
      <div><dt>{{ isOwn ? t('st.myVideos') : t('st.totalVideos') }}</dt><dd>{{ data.total }}</dd></div>
      <div><dt>{{ t('st.storage') }}</dt><dd>{{ fmtSize(data.totalSize) }}</dd></div>
      <div><dt>{{ t('st.totalViews') }}</dt><dd>{{ data.views }}</dd></div>
      <div><dt>{{ t('st.today') }}</dt><dd>{{ todayCount }}</dd></div>
    </dl>
    <section class="panel pad">
      <h2>{{ t('st.last14') }}</h2>
      <DayBars :by-day="data.byDay" />
    </section>
  </div>
</template>
