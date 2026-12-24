<script setup lang="ts">
import StreamLines from '../components/StreamLines.vue'
import { t } from '../i18n'
</script>

<template>
  <div class="empty">
    <h1>{{ t('nf.title') }}</h1>
    <p>{{ t('nf.body') }}</p>
    <RouterLink class="btn primary" to="/">{{ t('nf.home') }}</RouterLink>
    <StreamLines />
  </div>
</template>
