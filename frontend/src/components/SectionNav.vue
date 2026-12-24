<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import type { IconName } from '../icons'
import Icon from './Icon.vue'

export interface Section { id: string; label: string; icon: IconName }
const props = defineProps<{ title: string; base: string; items: Section[]; current: string }>()

// On a phone the list becomes a scrolling strip; keep the current item in it.
const nav = ref<HTMLElement>()
const reveal = async () => {
  await nextTick()
  nav.value?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' })
}
onMounted(reveal)
watch(() => props.current, reveal)
</script>

<template>
  <nav ref="nav" class="side" :aria-label="title">
    <h1 class="side-title">{{ title }}</h1>
    <div class="side-items">
      <RouterLink v-for="s in items" :key="s.id" :to="`${base}/${s.id}`" :class="{ on: s.id === current }"
                  :aria-current="s.id === current ? 'page' : undefined">
        <Icon :name="s.icon" />{{ s.label }}
      </RouterLink>
    </div>
  </nav>
</template>

<style scoped>
.side { position: sticky; top: calc(var(--header) + 28px); min-width: 0; }
.side-title { margin: 0 0 14px 12px; font-size: 20px; }
.side-items { display: grid; gap: 2px; }
.side a {
  display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: var(--r);
  color: var(--ink-2); font-size: 14px; font-weight: 550; text-decoration: none; white-space: nowrap;
}
.side a svg { color: var(--ink-3); }
.side a:hover { background: var(--sunken); color: var(--ink); }
.side a.on { background: var(--soft); color: var(--accent); }
.side a.on svg { color: inherit; }
@media (max-width: 900px) {
  .side { position: static; }
  .side-title { margin-left: 0; }
  .side-items { display: flex; margin: 0 -16px; padding: 2px 16px; overflow-x: auto; scrollbar-width: none; }
  .side-items::-webkit-scrollbar { display: none; }
  .side a { flex: none; }
}
</style>
