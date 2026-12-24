<script setup lang="ts">
/**
 * Terms of service. The body is admin-authored HTML from site settings — the
 * same trusted-injection contract as the notice and ad slots.
 */
import { computed, onMounted } from 'vue'
import { ensureSite, state } from '../api'
import { t } from '../i18n'

const body = computed(() => String(state.conf?.terms || '').trim())
onMounted(ensureSite)
</script>

<template>
  <article class="terms">
    <h1>{{ t('terms.title') }}</h1>
    <div v-if="body" class="site-html" v-html="body" />
    <p v-else class="muted">{{ t('terms.empty') }}</p>
  </article>
</template>

<style scoped>
.terms { max-width: 68ch; margin: 0 auto; line-height: 1.75; }
.terms h1 { margin-bottom: 20px; }
.terms :deep(:is(h2, h3)) { margin: 28px 0 8px; }
.terms :deep(p) { margin: 12px 0; }
.terms :deep(:is(ul, ol)) { padding-left: 22px; }
</style>
