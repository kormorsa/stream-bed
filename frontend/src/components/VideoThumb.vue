<script setup lang="ts">
import { ref, watch } from 'vue'
import { fmtDur } from '../api'
import Icon from './Icon.vue'

const props = defineProps<{ src?: string; duration?: number; kind?: string }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <span class="thumb">
    <img v-if="src && !failed" :src="src" alt="" loading="lazy" @error="failed = true" />
    <Icon v-else :name="kind === 'image' ? 'image' : kind === 'other' ? 'file' : 'film'" :size="26" />
    <span v-if="duration && kind !== 'image'" class="dur num">{{ fmtDur(duration) }}</span>
  </span>
</template>
