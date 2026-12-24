<script setup lang="ts">
/**
 * Visibility of an existing file.
 *
 * A menu rather than the old click-to-cycle pill: cycling meant one stray click
 * on a link-only file published it to the gallery.
 */
import { t } from '../i18n'
import { VIS, visOf } from '../visibility'
import type { Visibility } from '../api'
import Icon from './Icon.vue'

const props = defineProps<{ value: Visibility }>()
const emit = defineEmits<{ change: [v: Visibility] }>()

function pick(e: Event) {
  const el = e.target as HTMLSelectElement
  const next = el.value as Visibility
  el.value = props.value                    // stays put until the server agrees
  if (next !== props.value) emit('change', next)
}
</script>

<template>
  <span class="vis" :title="t(visOf(value).hint)">
    <Icon :name="visOf(value).icon" :size="15" />
    <select class="select sm" :value="value" :aria-label="t('ad.visibility')" @change="pick">
      <option v-for="v in VIS" :key="v.id" :value="v.id">{{ t(v.label) }}</option>
    </select>
  </span>
</template>

<style scoped>
.vis { position: relative; display: inline-block; flex: none; }
.vis svg { position: absolute; left: 10px; top: 50%; translate: 0 -50%; color: var(--ink-3); pointer-events: none; }
.vis .select { width: 132px; padding-left: 32px; border-color: var(--line); background-color: transparent; }
</style>
