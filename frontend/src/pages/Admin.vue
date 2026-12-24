<script setup lang="ts">
import { computed, onMounted, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ensureSite, state } from '../api'
import SectionNav, { type Section } from '../components/SectionNav.vue'
import { locale, t } from '../i18n'
import AdminBackups from './admin/AdminBackups.vue'
import AdminDash from './admin/AdminDash.vue'
import AdminHooks from './admin/AdminHooks.vue'
import AdminLogs from './admin/AdminLogs.vue'
import AdminSecurity from './admin/AdminSecurity.vue'
import AdminSettings from './admin/AdminSettings.vue'
import AdminUsers from './admin/AdminUsers.vue'
import AdminVideos from './admin/AdminVideos.vue'

const route = useRoute()
const router = useRouter()
const PAGES: Record<string, Component> = {
  dash: AdminDash, videos: AdminVideos, recycle: AdminVideos, users: AdminUsers, security: AdminSecurity,
  logs: AdminLogs, backups: AdminBackups, hooks: AdminHooks, settings: AdminSettings,
}
const items = computed<Section[]>(() => [
  { id: 'dash', label: t('ad.tabDash'), icon: 'gauge' },
  { id: 'videos', label: t('ad.tabVideos'), icon: 'film' },
  { id: 'recycle', label: t('my.tabRecycle'), icon: 'trash' },
  { id: 'users', label: t('ad.tabUsers'), icon: 'users' },
  { id: 'security', label: t('ad.tabSecurity'), icon: 'shield' },
  { id: 'logs', label: t('ad.logs'), icon: 'list' },
  { id: 'backups', label: t('ad.tabBackups'), icon: 'archive' },
  { id: 'hooks', label: t('ad.tabHooks'), icon: 'hook' },
  { id: 'settings', label: t('ad.tabSettings'), icon: 'sliders' },
])
const current = computed(() => (String(route.params.tab) in PAGES ? String(route.params.tab) : 'dash'))
const isAdmin = computed(() => state.me?.role === 'admin')
/** Server-rendered strings change with the language, so lists reload — but never a half-edited form. */
const pageKey = computed(() => (current.value === 'settings' ? current.value : `${current.value}-${locale.value}`))

onMounted(ensureSite)
watch(() => state.checked && !isAdmin.value, out => { if (out && route.name === 'admin') router.push('/login') }, { immediate: true })
</script>

<template>
  <div v-if="isAdmin" class="work">
    <SectionNav :title="t('ad.title')" base="/admin" :items="items" :current="current" />
    <component :is="PAGES[current]" :key="pageKey" v-bind="current === 'recycle' ? { bin: true } : {}" />
  </div>
</template>
