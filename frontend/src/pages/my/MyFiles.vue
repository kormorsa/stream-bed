<script setup lang="ts">
/** The owner's files — or, with `bin`, the ones waiting in the recycle bin. */
import { computed, onMounted, ref, watch } from 'vue'
import { fmtSize, type Collection, type Tag, type VideoItem, type Visibility } from '../../api'
import AppPager from '../../components/AppPager.vue'
import Icon from '../../components/Icon.vue'
import ShareBox from '../../components/ShareBox.vue'
import ShareLinks from '../../components/ShareLinks.vue'
import StatusTag from '../../components/StatusTag.vue'
import VideoThumb from '../../components/VideoThumb.vue'
import VisSelect from '../../components/VisSelect.vue'
import { copyText } from '../../clipboard'
import { ask, askText } from '../../dialog'
import { t } from '../../i18n'
import { linkFor } from '../../links'
import { act, get, onSettled, usePaged } from '../../remote'
import { toast } from '../../toast'
import { VIS } from '../../visibility'

const props = defineProps<{ bin?: boolean }>()

const q = ref('')
const sort = ref('uploaded')
const order = ref<'asc' | 'desc'>('desc')
const tag = ref(0)
const { items, total, page, loading, load, restart, size } = usePaged<VideoItem>(12, () =>
  `${props.bin ? '/api/recycle' : '/api/videos'}?sort=${sort.value}&order=${order.value}`
  + (props.bin ? '' : `&q=${encodeURIComponent(q.value)}${tag.value ? `&tag=${tag.value}` : ''}`))
watch([sort, order, tag], restart)
onSettled(q, restart)

const tags = ref<Tag[]>([])
const colls = ref<Collection[]>([])
const loadTags = async () => { tags.value = (await get('/api/tags', { items: tags.value })).items }
onMounted(async () => {
  load()
  if (props.bin) return
  loadTags()
  colls.value = (await get('/api/collections', { items: colls.value })).items
})

const label = (v: VideoItem) => v.orig || v.name
const openShare = ref('')

// ---- one file ----
async function del(v: VideoItem) {
  if (await act(`/api/videos/${v.name}`, 'DELETE', undefined, t('my.movedToBin'))) load()
}
async function restore(v: VideoItem) {
  const j = await act(`/api/videos/${v.name}/restore`, 'POST')
  if (!j) return
  toast(t(j.status === 'banned' ? 'my.restoredHeld' : 'my.restored'), j.status !== 'banned')
  load()
}
async function purge(v: VideoItem) {
  if (!await ask(t('my.confirmForce', label(v)), t('my.forceDelete'), { danger: true })) return
  if (await act(`/api/videos/${v.name}/force`, 'DELETE', undefined, t('my.forceDeleted'))) load()
}
async function setVisibility(v: VideoItem, visibility: Visibility) {
  if (await act(`/api/videos/${v.name}`, 'PATCH', { visibility }, t('vis.changed'))) v.visibility = visibility
}
async function untag(v: VideoItem, tg: Tag) {
  const j = await act(`/api/videos/${v.name}/tags`, 'DELETE', { id: tg.id })
  if (j) { v.tags = j.tags; loadTags() }
}
async function emptyBin() {
  if (!await ask(t('bin.confirmOwn', total.value), t('bin.empty'), { danger: true })) return
  const j = await act('/api/recycle', 'DELETE')
  if (j) { toast(t('bin.purged', j.purged, fmtSize(j.freed))); load() }
}

// ---- selection ----
const picked = ref<string[]>([])
// Anything no longer on screen cannot be acted on, so drop it from the selection.
watch(items, list => { picked.value = picked.value.filter(n => list.some(v => v.name === n)) })
const allPicked = computed(() => items.value.length > 0 && picked.value.length === items.value.length)
const pickAll = () => { picked.value = allPicked.value ? [] : items.value.map(v => v.name) }

const busy = ref(false)
async function bulk(action: string, extra: Record<string, unknown> = {}) {
  busy.value = true
  const j = await act('/api/videos/bulk', 'POST', { action, names: picked.value, ...extra })
  busy.value = false
  if (!j) return
  toast(j.skipped ? t('blk.someSkipped', j.done, j.skipped) : t('blk.done', j.done))
  picked.value = []
  load()
  if (!props.bin) loadTags()
}
async function bulkPurge() {
  if (await ask(t('blk.confirmForce', picked.value.length), t('blk.force'), { danger: true })) bulk('force')
}
async function bulkTag() {
  const name = await askText(t('blk.tag'), t('c.ok'), { label: t('blk.tagPrompt') })
  if (name) bulk('tag', { tag: name })
}
async function addTo(id: string) {
  const j = await act(`/api/collections/${id}/items`, 'POST', { names: picked.value })
  if (j) { toast(t('cl.added', j.changed)); picked.value = [] }
}
/** A select used as a menu: run the choice, then fall back to its label. */
function menu(e: Event, run: (value: string) => void) {
  const el = e.target as HTMLSelectElement
  const value = el.value
  el.selectedIndex = 0
  if (value) run(value)
}
</script>

<template>
  <div v-if="picked.length" class="toolbar picked">
    <b class="num">{{ t('blk.selected', picked.length) }}</b>
    <button class="btn quiet sm" @click="picked = []">{{ t('blk.clear') }}</button>
    <span class="grow" />
    <template v-if="!bin">
      <select class="select sm auto" :disabled="busy" :aria-label="t('blk.visibility')" @change="menu($event, v => bulk('visibility', { visibility: v }))">
        <option value="">{{ t('blk.visibility') }}</option>
        <option v-for="v in VIS" :key="v.id" :value="v.id">{{ t(v.label) }}</option>
      </select>
      <select v-if="colls.length" class="select sm auto" :disabled="busy" :aria-label="t('blk.addTo')" @change="menu($event, addTo)">
        <option value="">{{ t('blk.addTo') }}</option>
        <option v-for="c in colls" :key="c.id" :value="c.id">{{ c.title }}</option>
      </select>
      <button class="btn sm" :disabled="busy" @click="bulkTag"><Icon name="tag" :size="15" />{{ t('blk.tag') }}</button>
      <button class="btn danger sm" :disabled="busy" @click="bulk('delete')"><Icon name="trash" :size="15" />{{ t('blk.delete') }}</button>
    </template>
    <template v-else>
      <button class="btn sm" :disabled="busy" @click="bulk('restore')"><Icon name="restore" :size="15" />{{ t('blk.restore') }}</button>
      <button class="btn danger sm" :disabled="busy" @click="bulkPurge"><Icon name="trash" :size="15" />{{ t('blk.force') }}</button>
    </template>
  </div>

  <div v-else class="toolbar">
    <label v-if="!bin" class="search"><Icon name="search" :size="16" /><input v-model="q" class="input" type="search" :placeholder="t('my.searchMine')" :aria-label="t('my.searchMine')" /></label>
    <p v-else class="hint">{{ t('bin.note') }}</p>
    <span class="grow" />
    <select v-if="!bin && tags.length" v-model="tag" class="select auto" :aria-label="t('tg.title')">
      <option :value="0">{{ t('tg.all') }}</option>
      <option v-for="tg in tags" :key="tg.id" :value="tg.id">{{ tg.name }} ({{ tg.n }})</option>
    </select>
    <select v-model="sort" class="select auto" :aria-label="t('sort.label')">
      <option v-for="s in ['uploaded', 'size', 'duration', 'views', 'name']" :key="s" :value="s">{{ t('sort.' + s) }}</option>
    </select>
    <button class="btn icon" :title="t(order === 'desc' ? 'sort.desc' : 'sort.asc')" :aria-label="t(order === 'desc' ? 'sort.desc' : 'sort.asc')"
            @click="order = order === 'desc' ? 'asc' : 'desc'"><Icon :name="order === 'desc' ? 'down' : 'up'" /></button>
    <button v-if="bin" class="btn danger" :disabled="!total" @click="emptyBin">{{ t('bin.empty') }}</button>
  </div>

  <div class="panel">
    <div v-if="!items.length && !loading" class="empty">
      <Icon :name="bin ? 'trash' : 'film'" :size="34" />
      <p>{{ bin ? t('bin.emptyState') : q || tag ? t('my.noMatch') : t('my.noFiles') }}</p>
      <RouterLink v-if="!bin && !q && !tag" class="btn primary" to="/">{{ t('my.goUpload') }}</RouterLink>
    </div>
    <ul v-else class="list files" :class="{ bin }">
      <li v-if="items.length" class="all">
        <label class="row small muted"><input type="checkbox" class="check" :checked="allPicked" @change="pickAll" />{{ t('blk.selectAll') }}</label>
      </li>
      <li v-for="v in items" :key="v.name" class="file" :class="{ on: picked.includes(v.name) }">
        <input v-model="picked" type="checkbox" class="check" :value="v.name" :aria-label="t('blk.pick', label(v))" />
        <component :is="bin || v.visibility === 'protected' ? 'span' : 'a'" :href="v.player" target="_blank" class="pic" tabindex="-1">
          <VideoThumb :src="v.status === 'processing' ? undefined : v.thumb" :duration="v.duration" :kind="v.kind" />
        </component>
        <div class="info">
          <div class="row head"><b class="clip">{{ label(v) }}</b><StatusTag v-if="v.held || (!bin && v.status !== 'ok')" :status="v.status" :held="v.held" /></div>
          <span class="muted small num">
            {{ fmtSize(v.size) }}<template v-if="v.width"> · {{ v.width }}×{{ v.height }}</template> · <span class="nb">{{ v.uploaded.slice(0, 10) }}</span> · {{ t('c.views', v.views) }}
          </span>
          <div v-if="!bin && v.tags?.length" class="tags">
            <span v-for="tg in v.tags" :key="tg.id" class="tag">{{ tg.name }}<button :title="t('tg.remove', tg.name)" :aria-label="t('tg.remove', tg.name)" @click="untag(v, tg)"><Icon name="close" :size="11" /></button></span>
          </div>
        </div>
        <div v-if="!bin" class="ops">
          <VisSelect :value="v.visibility" @change="setVisibility(v, $event)" />
          <button v-if="v.visibility !== 'protected'" class="btn quiet icon" :title="t('my.copyDirect')" :aria-label="t('my.copyDirect')" @click="copyText(linkFor(v, 'direct'))"><Icon name="link" /></button>
          <button class="btn quiet sm" :class="{ on: openShare === v.name }" :aria-expanded="openShare === v.name" @click="openShare = openShare === v.name ? '' : v.name"><Icon name="share" :size="16" />{{ t('c.share') }}</button>
          <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(v)"><Icon name="trash" /></button>
        </div>
        <div v-else class="ops">
          <button class="btn sm" @click="restore(v)">{{ t('c.restore') }}</button>
          <button class="btn quiet danger sm" @click="purge(v)">{{ t('my.forceDelete') }}</button>
        </div>
        <div v-if="!bin && openShare === v.name" class="under">
          <ShareLinks v-if="v.visibility === 'protected'" :name="v.name" />
          <ShareBox v-else :item="v" />
        </div>
      </li>
    </ul>
  </div>
  <AppPager v-model="page" :total="total" :size="size" />
  <p v-if="!bin && items.some(v => v.visibility === 'private')" class="hint foot">{{ t('vis.warning') }}</p>
</template>

<style scoped>
.toolbar { min-height: 38px; }
.picked { margin: -5px -12px 9px; padding: 7px 12px; border-radius: var(--r); background: var(--soft); }
.all { padding-block: 9px !important; }
.all label { width: fit-content; cursor: pointer; }
.files { container-type: inline-size; }
.file { display: grid; grid-template-columns: auto 116px minmax(0, 1fr) auto; align-items: center; gap: 10px 14px; }
.file.on { background: color-mix(in srgb, var(--soft) 45%, var(--surface)); }
.head { flex-wrap: nowrap; gap: 8px; }
.tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.tags .tag { padding-right: 3px; }
.tags button { display: grid; place-items: center; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 4px; background: none; color: var(--ink-3); }
.tags button:hover { color: var(--bad); }
.under { grid-column: 1 / -1; }
.foot { margin-top: 14px; max-width: 78ch; }
/* no room beside the title: the controls move under it, on the title's own left edge */
@container (max-width: 780px) {
  .files:not(.bin) .file { grid-template-columns: auto 116px minmax(0, 1fr); }
  .files:not(.bin) .file > .ops { grid-column: 3; justify-content: flex-start; }
}
@container (max-width: 520px) {
  .file, .files:not(.bin) .file { grid-template-columns: auto 92px minmax(0, 1fr); gap: 10px 12px; }
  .file > .ops, .files:not(.bin) .file > .ops { grid-column: 2 / -1; justify-content: flex-start; }
}
</style>
