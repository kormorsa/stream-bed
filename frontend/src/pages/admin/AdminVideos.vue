<script setup lang="ts">
/** Every user's files — or, with `bin`, the site-wide recycle bin. */
import { onMounted, ref, watch } from 'vue'
import { fmtDur, fmtSize, type VideoItem, type Visibility } from '../../api'
import AppPager from '../../components/AppPager.vue'
import Icon from '../../components/Icon.vue'
import ShareBox from '../../components/ShareBox.vue'
import ShareLinks from '../../components/ShareLinks.vue'
import StatusTag from '../../components/StatusTag.vue'
import VideoThumb from '../../components/VideoThumb.vue'
import VisSelect from '../../components/VisSelect.vue'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, onSettled, usePaged } from '../../remote'
import { toast } from '../../toast'
import { VIS } from '../../visibility'

const props = defineProps<{ bin?: boolean }>()

const q = ref('')
const status = ref('')
const vis = ref('')
const sort = ref('uploaded')
const order = ref<'asc' | 'desc'>('desc')
const { items, total, page, loading, load, restart, size } = usePaged<VideoItem>(15, () =>
  `${props.bin ? '/api/recycle' : '/api/videos'}?all=1&sort=${sort.value}&order=${order.value}`
  + (props.bin ? '' : `&q=${encodeURIComponent(q.value)}&status=${status.value}&visibility=${vis.value}`))
watch([status, vis, sort, order], restart)
onSettled(q, restart)
onMounted(load)

const openShare = ref('')
const label = (v: VideoItem) => v.orig || v.name

async function run(v: VideoItem, action: '' | 'ban' | 'unban' | 'force', method = 'POST') {
  if (await act(`/api/videos/${v.name}${action && '/' + action}`, method, undefined, t('c.done'))) load()
}
async function ban(v: VideoItem) {
  if (await ask(t('ad.confirmBan', label(v)), t('ad.quarantine'), { danger: true, body: t('ad.banBody') })) run(v, 'ban')
}
async function del(v: VideoItem) {
  if (await ask(t('my.confirmDelete', label(v)), t('c.delete'), { danger: true })) run(v, '', 'DELETE')
}
async function purge(v: VideoItem) {
  if (await ask(t('my.confirmForce', label(v)), t('my.forceDelete'), { danger: true })) run(v, 'force', 'DELETE')
}
async function restore(v: VideoItem) {
  const j = await act(`/api/videos/${v.name}/restore`, 'POST')
  if (!j) return
  toast(t(j.status === 'banned' ? 'ad.restoredHeld' : 'my.restored'))
  load()
}
async function setVisibility(v: VideoItem, visibility: Visibility) {
  if (await act(`/api/videos/${v.name}`, 'PATCH', { visibility }, t('vis.changed'))) v.visibility = visibility
}
async function emptyBin() {
  if (!await ask(t('bin.confirmAll', total.value), t('bin.empty'), { danger: true })) return
  const j = await act('/api/recycle?all=1', 'DELETE')
  if (j) { toast(t('bin.purged', j.purged, fmtSize(j.freed))); load() }
}
</script>

<template>
  <div>
    <div class="toolbar">
      <template v-if="!bin">
        <label class="search"><Icon name="search" :size="16" /><input v-model="q" class="input" type="search" :placeholder="t('exp.searchPlaceholder')" :aria-label="t('c.search')" /></label>
        <span class="grow" />
        <select v-model="status" class="select auto" :aria-label="t('ad.status')">
          <option value="">{{ t('ad.allStatus') }}</option><option value="ok">{{ t('s.ok') }}</option>
          <option value="processing">{{ t('s.processing') }}</option><option value="banned">{{ t('s.banned') }}</option>
        </select>
        <select v-model="vis" class="select auto" :aria-label="t('ad.visibility')">
          <option value="">{{ t('vis.filterAll') }}</option>
          <option v-for="v in VIS" :key="v.id" :value="v.id">{{ t(v.label) }}</option>
        </select>
      </template>
      <template v-else><p class="hint">{{ t('bin.noteAll') }}</p><span class="grow" /></template>
      <select v-model="sort" class="select auto" :aria-label="t('sort.label')">
        <option v-for="s in ['uploaded', 'size', 'duration', 'views', 'name']" :key="s" :value="s">{{ t('sort.' + s) }}</option>
      </select>
      <button class="btn icon" :title="t(order === 'desc' ? 'sort.desc' : 'sort.asc')" :aria-label="t(order === 'desc' ? 'sort.desc' : 'sort.asc')"
              @click="order = order === 'desc' ? 'asc' : 'desc'"><Icon :name="order === 'desc' ? 'down' : 'up'" /></button>
      <button v-if="bin" class="btn danger" :disabled="!total" @click="emptyBin">{{ t('bin.empty') }}</button>
    </div>

    <div class="panel">
      <div v-if="!items.length && !loading" class="empty"><Icon :name="bin ? 'trash' : 'film'" :size="34" /><p>{{ t(bin ? 'bin.emptyState' : 'ad.noVideos') }}</p></div>
      <div v-else class="table-wrap">
        <table class="tbl">
          <thead><tr>
            <th colspan="2">{{ t('ad.file') }}</th><th class="hide-m">{{ t('ad.uploader') }}</th>
            <th v-if="!bin">{{ t('ad.status') }}</th><th v-if="!bin">{{ t('ad.visibility') }}</th><th v-if="!bin" class="r hide-m">{{ t('ad.play') }}</th>
            <th class="r"><span class="sr">{{ t('ad.actions') }}</span></th>
          </tr></thead>
          <tbody>
            <template v-for="v in items" :key="v.name">
              <tr>
                <td class="pic"><VideoThumb :src="v.status === 'processing' ? undefined : v.thumb" :kind="v.kind" /></td>
                <td class="name">
                  <a v-if="!bin && v.visibility !== 'protected' && v.status !== 'banned'" class="clip title" :href="v.player" target="_blank">{{ label(v) }}</a>
                  <b v-else class="clip title">{{ label(v) }}</b>
                  <span class="muted small num">{{ fmtSize(v.size) }}<template v-if="v.duration && v.kind !== 'image'"> · {{ fmtDur(v.duration) }}</template><template v-if="v.width"> · {{ v.width }}×{{ v.height }}</template> · <span class="nb">{{ v.uploaded.slice(0, 10) }}</span></span>
                  <StatusTag v-if="bin && v.held" status="banned" />
                </td>
                <td class="hide-m">{{ v.username || t('ad.guest') }}<div class="muted small mono" :title="v.ip_region">{{ v.ip }}</div></td>
                <td v-if="!bin"><StatusTag :status="v.status" /><div v-if="v.mod_score >= 0" class="muted small num">{{ t('ad.modScore', Math.round(v.mod_score * 100)) }}</div></td>
                <td v-if="!bin"><VisSelect :value="v.visibility" @change="setVisibility(v, $event)" /></td>
                <td v-if="!bin" class="r num hide-m">{{ v.views }}</td>
                <td>
                  <div v-if="!bin" class="ops">
                    <button class="btn quiet icon" :class="{ on: openShare === v.name }" :title="t('c.share')" :aria-label="t('c.share')" :aria-expanded="openShare === v.name" @click="openShare = openShare === v.name ? '' : v.name"><Icon name="share" /></button>
                    <button v-if="v.status !== 'banned'" class="btn quiet icon" :title="t('ad.quarantine')" :aria-label="t('ad.quarantine')" @click="ban(v)"><Icon name="ban" /></button>
                    <button v-else class="btn sm" @click="run(v, 'unban')">{{ t('ad.unquarantine') }}</button>
                    <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(v)"><Icon name="trash" /></button>
                  </div>
                  <div v-else class="ops">
                    <button class="btn sm" @click="restore(v)">{{ t('c.restore') }}</button>
                    <button class="btn quiet danger sm" @click="purge(v)">{{ t('my.forceDelete') }}</button>
                  </div>
                </td>
              </tr>
              <tr v-if="!bin && openShare === v.name" class="under"><td colspan="7">
                <ShareLinks v-if="v.visibility === 'protected'" :name="v.name" /><ShareBox v-else :item="v" />
              </td></tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
    <AppPager v-model="page" :total="total" :size="size" />
  </div>
</template>

<style scoped>
.pic { width: 1px; padding-right: 0 !important; }
.title { display: block; font-weight: 600; color: var(--ink); text-decoration: none; }
a.title:hover { color: var(--accent); text-decoration: underline; }
.under td { padding-top: 0; border-top: 0; }
/* the thumbnail gives way on a phone; its cell stays, or the columns would slip under the wrong headings */
@media (max-width: 720px) {
  .pic { padding: 0 !important; }
  .pic > * { display: none; }
  .name { max-width: 190px !important; padding-left: 20px !important; }
}
</style>
