<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { api, fmtSize, type VideoItem } from '../api'
import AppPager from '../components/AppPager.vue'
import Icon from '../components/Icon.vue'
import VideoThumb from '../components/VideoThumb.vue'
import { locale, t } from '../i18n'

const SIZE = 24
const videos = ref<VideoItem[]>([])
const total = ref(0)
const loading = ref(true)
const errKey = ref('')
const q = ref('')
const page = ref(1)
/** Newest first by default; "most viewed" is the other one visitors reach for. */
const sort = ref('uploaded')

async function load() {
  loading.value = true
  errKey.value = ''
  try {
    const res = await api(`/api/public/videos?page=${page.value}&size=${SIZE}&q=${encodeURIComponent(q.value)}&sort=${sort.value}&order=desc`)
    // Without this the 403 body fell through to `j.items || []` and the page
    // claimed "nothing here yet" when the gallery was simply switched off.
    if (!res.ok) { errKey.value = 'exp.closed'; videos.value = []; total.value = 0; return }
    const j = await res.json()
    videos.value = j.items || []
    total.value = j.total || 0
  } catch { errKey.value = 'st.loadFailed' } finally { loading.value = false }
}

const restart = () => { page.value === 1 ? load() : (page.value = 1) }
let debounce: number | undefined
watch(q, () => { clearTimeout(debounce); debounce = window.setTimeout(restart, 300) })
watch(sort, restart)
watch(page, load)
watch(locale, load)          // server-side messages depend on the language
onMounted(load)
</script>

<template>
  <div class="page-head">
    <h1>{{ t('exp.title') }}</h1>
    <span class="grow" />
    <label class="search"><Icon name="search" :size="16" /><input v-model="q" class="input" type="search" :placeholder="t('exp.searchPlaceholder')" :aria-label="t('c.search')" /></label>
    <select v-model="sort" class="select auto" :aria-label="t('sort.label')">
      <option v-for="s in ['uploaded', 'views', 'size', 'duration']" :key="s" :value="s">{{ t('sort.' + s) }}</option>
    </select>
  </div>

  <div v-if="errKey || (!loading && !videos.length)" class="empty">
    <Icon name="film" :size="34" />
    <p>{{ errKey ? t(errKey) : q ? t('exp.noMatch', q) : t('exp.empty') }}</p>
    <RouterLink v-if="!errKey && !q" class="btn" to="/">{{ t('exp.uploadFirst') }}</RouterLink>
  </div>

  <div class="gallery" :aria-busy="loading">
    <a v-for="v in videos" :key="v.name" class="clip-card" :href="v.player" target="_blank">
      <VideoThumb :src="v.thumb" :duration="v.duration" :kind="v.kind" />
      <span>
        <b class="clip">{{ v.orig || v.name }}</b>
        <span class="muted small num">{{ t('c.views', v.views) }} · {{ fmtSize(v.size) }} · <span class="nb">{{ v.uploaded.slice(0, 10) }}</span></span>
      </span>
    </a>
  </div>
  <AppPager v-model="page" :total="total" :size="SIZE" />
</template>

<style scoped>
/* phone: the title takes its own line, search and sort share the next */
@media (max-width: 560px) {
  h1 { flex: 1 0 100%; }
  .grow { display: none; }
  .search { flex-basis: 150px; max-width: none; }
}
</style>
