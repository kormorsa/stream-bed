<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ensureSite, state } from '../api'
import SectionNav, { type Section } from '../components/SectionNav.vue'
import { t } from '../i18n'
import MyAccount from './my/MyAccount.vue'
import MyCollections from './my/MyCollections.vue'
import MyFiles from './my/MyFiles.vue'
import MyKeys from './my/MyKeys.vue'
import MyTags from './my/MyTags.vue'

const route = useRoute()
const router = useRouter()
const items = computed<Section[]>(() => [
  { id: 'videos', label: t('my.tabVideos'), icon: 'film' },
  { id: 'collections', label: t('cl.title'), icon: 'layers' },
  { id: 'tags', label: t('tg.title'), icon: 'tag' },
  { id: 'recycle', label: t('my.tabRecycle'), icon: 'trash' },
  { id: 'keys', label: t('my.tabKeys'), icon: 'key' },
  { id: 'account', label: t('my.tabAccount'), icon: 'user' },
])
const current = computed(() => items.value.find(s => s.id === route.params.tab)?.id || 'videos')

// Covers arriving signed out, and a session that runs out while the page is open.
onMounted(ensureSite)
watch(() => state.checked && !state.me, out => { if (out && route.name === 'my') router.push('/login') }, { immediate: true })
</script>

<template>
  <div v-if="state.me" class="work">
    <SectionNav :title="t('my.title')" base="/my" :items="items" :current="current" />
    <div>
      <MyFiles v-if="current === 'videos'" key="videos" />
      <MyFiles v-else-if="current === 'recycle'" key="recycle" bin />
      <MyCollections v-else-if="current === 'collections'" />
      <MyTags v-else-if="current === 'tags'" />
      <MyKeys v-else-if="current === 'keys'" />
      <MyAccount v-else />
    </div>
  </div>
</template>
