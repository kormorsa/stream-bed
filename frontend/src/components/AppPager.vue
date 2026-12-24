<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../i18n'

const props = defineProps<{ total: number; size: number }>()
const page = defineModel<number>({ required: true })
const pages = computed(() => Math.max(1, Math.ceil(props.total / props.size)))
</script>

<template>
  <nav v-if="pages > 1" class="pager">
    <button class="btn sm" :disabled="page <= 1" @click="page--">{{ t('c.prev') }}</button>
    <span class="num">{{ page }} / {{ pages }}</span>
    <button class="btn sm" :disabled="page >= pages" @click="page++">{{ t('c.next') }}</button>
  </nav>
</template>
