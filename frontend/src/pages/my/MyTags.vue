<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Tag } from '../../api'
import Icon from '../../components/Icon.vue'
import { ask, askText } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'

const tags = ref<Tag[]>([])
const loaded = ref(false)
async function load() {
  tags.value = (await get('/api/tags', { items: tags.value })).items
  loaded.value = true
}
onMounted(load)

async function rename(tg: Tag) {
  const name = await askText(t('tg.rename'), t('c.save'), { label: t('tg.newName'), value: tg.name, hint: t('tg.renameHint') })
  if (name && name !== tg.name && await act(`/api/tags/${tg.id}`, 'PATCH', { name }, t('c.saved'))) load()
}
async function del(tg: Tag) {
  if (!await ask(t('tg.confirmDelete', tg.name), t('c.delete'), { danger: true })) return
  if (await act(`/api/tags/${tg.id}`, 'DELETE', undefined, t('ad.deleted'))) load()
}
</script>

<template>
  <div class="panel">
    <div v-if="loaded && !tags.length" class="empty"><Icon name="tag" :size="34" /><p>{{ t('tg.empty') }}</p></div>
    <ul class="list">
      <li v-for="tg in tags" :key="tg.id" class="row">
        <b>{{ tg.name }}</b><span class="muted small num grow">{{ t('tg.count', tg.n ?? 0) }}</span>
        <button class="btn quiet sm" @click="rename(tg)">{{ t('tg.rename') }}</button>
        <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(tg)"><Icon name="trash" /></button>
      </li>
    </ul>
  </div>
</template>
