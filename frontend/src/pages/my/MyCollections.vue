<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { siteBase, type Collection, type VideoItem } from '../../api'
import Icon from '../../components/Icon.vue'
import VideoThumb from '../../components/VideoThumb.vue'
import { copyText } from '../../clipboard'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'

const colls = ref<Collection[]>([])
const loaded = ref(false)
const form = reactive({ title: '', descr: '', visibility: 'private' as 'public' | 'private' })
const openId = ref(0)
const members = ref<VideoItem[]>([])

async function load() {
  colls.value = (await get('/api/collections', { items: colls.value })).items
  loaded.value = true
}
onMounted(load)

async function create() {
  if (!await act('/api/collections', 'POST', form, t('cl.created'))) return
  Object.assign(form, { title: '', descr: '', visibility: 'private' })
  load()
}
async function del(c: Collection) {
  if (!await ask(t('cl.confirmDelete', c.title), t('c.delete'), { danger: true })) return
  if (!await act(`/api/collections/${c.id}`, 'DELETE', undefined, t('cl.deleted'))) return
  if (openId.value === c.id) openId.value = 0
  load()
}
async function toggle(c: Collection) {
  if (openId.value === c.id) { openId.value = 0; return }
  const j = await get<{ items: VideoItem[] } | null>(`/api/collections/${c.id}`, null)
  if (j) { members.value = j.items || []; openId.value = c.id }
}
async function removeItem(name: string) {
  if (!await act(`/api/collections/${openId.value}/items`, 'DELETE', { names: [name] }, t('cl.removed'))) return
  members.value = members.value.filter(v => v.name !== name)
  load()
}
/** Order is persisted as the whole list, so one swap is a full rewrite. */
async function move(i: number, dir: -1 | 1) {
  const before = members.value
  const next = before.slice()
  ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
  members.value = next
  if (!await act(`/api/collections/${openId.value}/order`, 'POST', { names: next.map(v => v.name) })) members.value = before
}
</script>

<template>
  <div class="stack">
    <form class="panel pad" @submit.prevent="create">
      <div class="panel-head"><h2>{{ t('cl.new') }}</h2></div>
      <div class="new">
        <div class="field"><label for="ct">{{ t('cl.name') }}</label><input id="ct" v-model="form.title" class="input" maxlength="120" /></div>
        <div class="field"><label for="cd">{{ t('cl.descr') }}</label><input id="cd" v-model="form.descr" class="input" maxlength="500" /></div>
        <div class="field"><label for="cv">{{ t('ad.visibility') }}</label>
          <select id="cv" v-model="form.visibility" class="select"><option value="private">{{ t('cl.private') }}</option><option value="public">{{ t('cl.public') }}</option></select></div>
        <button class="btn primary" :disabled="!form.title.trim()">{{ t('cl.create') }}</button>
      </div>
    </form>

    <div class="panel">
      <div v-if="loaded && !colls.length" class="empty"><Icon name="layers" :size="34" /><p>{{ t('cl.empty') }}</p></div>
      <ul class="list">
        <li v-for="c in colls" :key="c.id" class="coll">
          <div class="grow">
            <b>{{ c.title }}</b>
            <p class="muted small num">{{ t('cl.items', c.count) }} · {{ t(c.visibility === 'public' ? 'vis.public' : 'vis.private') }} · {{ c.updated.slice(0, 10) }}<template v-if="c.descr"> · {{ c.descr }}</template></p>
          </div>
          <div class="ops">
            <button class="btn quiet sm" :class="{ on: openId === c.id }" :aria-expanded="openId === c.id" @click="toggle(c)"><Icon name="edit" :size="15" />{{ t('cl.arrange') }}</button>
            <button class="btn quiet icon" :title="t('cl.copyLink')" :aria-label="t('cl.copyLink')" @click="copyText(siteBase() + c.url)"><Icon name="link" /></button>
            <a class="btn quiet icon" :href="c.url" target="_blank" :title="t('cl.open')" :aria-label="t('cl.open')"><Icon name="open" /></a>
            <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(c)"><Icon name="trash" /></button>
          </div>
          <div v-if="openId === c.id" class="members">
            <p v-if="!members.length" class="hint">{{ t('coll.empty') }}</p>
            <ol>
              <li v-for="(v, i) in members" :key="v.name">
                <span class="muted small num">{{ i + 1 }}</span>
                <VideoThumb :src="v.thumb" :kind="v.kind" />
                <span class="clip grow">{{ v.orig || v.name }}</span>
                <button class="btn quiet icon" :disabled="i === 0" :title="t('cl.up')" :aria-label="t('cl.up')" @click="move(i, -1)"><Icon name="up" /></button>
                <button class="btn quiet icon" :disabled="i === members.length - 1" :title="t('cl.down')" :aria-label="t('cl.down')" @click="move(i, 1)"><Icon name="down" /></button>
                <button class="btn quiet danger icon" :title="t('cl.remove')" :aria-label="t('cl.remove')" @click="removeItem(v.name)"><Icon name="close" /></button>
              </li>
            </ol>
            <p v-if="members.some(v => v.visibility === 'protected')" class="hint">{{ t('cl.protectedSkipped') }}</p>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.new { display: grid; grid-template-columns: 1fr 1.4fr 170px auto; gap: 14px; align-items: end; }
.coll { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.coll > .grow { flex: 1 1 240px; }
.members { flex-basis: 100%; padding: 12px 14px; border-radius: var(--r); background: var(--bg); }
.members ol { margin: 0; padding: 0; list-style: none; }
.members li { display: flex; align-items: center; gap: 10px; padding: 5px 0; }
.members li > .num { width: 20px; text-align: right; }
.members .thumb { width: 68px; flex: none; }
@media (max-width: 720px) { .new { grid-template-columns: minmax(0, 1fr); } .members .thumb { display: none; } }
</style>
