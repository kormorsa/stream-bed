<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../i18n'

const props = defineProps<{ status: string; held?: boolean }>()
const look = computed(() => {
  if (props.status === 'banned' || props.held) return ['bad', 's.banned']
  if (props.status === 'processing') return ['warn', 's.processing']
  if (props.status === 'recycled') return ['', 's.recycled']
  return ['ok', 's.ok']
})
</script>

<template><span class="tag" :class="look[0]">{{ t(look[1]) }}</span></template>
