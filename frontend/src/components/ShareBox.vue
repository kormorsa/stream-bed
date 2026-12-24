<script setup lang="ts">
/** All share formats for one item, each with its own copy button. */
import { copyText } from '../clipboard'
import { t } from '../i18n'
import { LINK_FORMATS, linkFor, type Linkable } from '../links'
import Icon from './Icon.vue'

defineProps<{ item: Linkable }>()
</script>

<template>
  <dl class="share">
    <div v-for="f in LINK_FORMATS" :key="f.key">
      <dt>{{ t(f.label) }}</dt>
      <dd class="mono clip">{{ linkFor(item, f.key) }}</dd>
      <button class="btn quiet sm" @click="copyText(linkFor(item, f.key))"><Icon name="copy" :size="15" />{{ t('c.copy') }}</button>
    </div>
  </dl>
</template>

<style scoped>
.share { margin: 0; padding: 6px 8px 6px 16px; border-radius: var(--r); background: var(--bg); }
.share div { display: grid; grid-template-columns: 104px minmax(0, 1fr) auto; align-items: center; gap: 12px; min-height: 38px; }
dt { font-size: 13px; font-weight: 550; color: var(--ink-2); }
dd { margin: 0; color: var(--ink-3); }
@media (max-width: 560px) { .share div { grid-template-columns: 84px minmax(0, 1fr) auto; } }
</style>
