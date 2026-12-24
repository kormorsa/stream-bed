<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { fmtSize, state, type Visibility } from '../api'
import Icon from '../components/Icon.vue'
import ShareLinks from '../components/ShareLinks.vue'
import StatusTag from '../components/StatusTag.vue'
import StreamLines from '../components/StreamLines.vue'
import VideoThumb from '../components/VideoThumb.vue'
import VisPicker from '../components/VisPicker.vue'
import { copyText } from '../clipboard'
import { t } from '../i18n'
import { LINK_FORMATS, linkFor, type LinkFormat } from '../links'
import { cancel, clearFinished, enqueue, results, tasks, uploading } from '../uploads'

const dragOver = ref(false)
const fileInput = ref<HTMLInputElement>()
const format = ref<LinkFormat>('player')

/** Per-batch visibility; defaults to the signed-in user's own preference. */
const visibility = ref<Visibility>('public')
watch(() => state.me, me => { if (me) visibility.value = me.default_visibility || 'public' }, { immediate: true })

const accept = computed(() => {
  const c = state.conf
  if (!c) return 'video/*'
  if (c.allow_other) return '*'
  const list = (s: string) => s.split(',').map(e => '.' + e.trim())
  return [...list(c.extensions || 'mp4'), ...(c.allow_images ? list(c.image_extensions || 'jpg,png') : [])].join(',')
})
const needsLogin = computed(() => !!state.conf && !state.me && (!!state.conf.must_login || !state.conf.allow_guest))

/** Link-only files have no link worth copying here; they get the share form instead. */
const linkable = computed(() => results.value.filter(u => u.visibility !== 'protected'))
// A guest has no say in visibility, so the site's own default applies.
const add = (files?: FileList | null) => enqueue(files, () => (state.me ? visibility.value : ''))

function onPick(e: Event) {
  const el = e.target as HTMLInputElement
  add(el.files)
  el.value = ''                      // picking the same file again must still fire
}
const onDrop = (e: DragEvent) => { dragOver.value = false; add(e.dataTransfer?.files) }
const percent = (sent: number, total: number) => Math.floor((sent / Math.max(1, total)) * 100)
</script>

<template>
  <div class="home" :class="{ solo: !state.me }">
    <section>
      <h1>{{ t('home.title') }}</h1>
      <p class="lead">{{ state.conf?.description || t('home.fallbackDesc') }}</p>

      <RouterLink v-if="needsLogin" to="/login" class="drop">
        <span class="drop-in"><Icon name="lock" :size="28" /><b>{{ t('home.signInFirst') }}</b><span class="muted">{{ t('home.signInHint') }}</span><span class="btn primary go">{{ t('nav.login') }}</span></span>
        <StreamLines />
      </RouterLink>
      <button v-else type="button" class="drop" :class="{ over: dragOver }" @click="fileInput?.click()"
              @dragover.prevent="dragOver = true" @dragleave="dragOver = false" @drop.prevent="onDrop">
        <span class="drop-in">
          <Icon name="upload" :size="28" />
          <b>{{ dragOver ? t('home.release') : t('home.drop') }}</b>
          <span class="muted">{{ t('home.limits', state.conf?.max_size_mb ?? 500, state.conf?.max_upload_files ?? 5) }}</span>
        </span>
        <StreamLines :flowing="dragOver || uploading" />
      </button>
      <input ref="fileInput" type="file" :accept="accept" multiple hidden @change="onPick" />
      <p v-if="state.conf?.tips" class="hint site-html tips" v-html="state.conf.tips" />
    </section>

    <aside v-if="state.me">
      <h2>{{ t('home.uploadAs') }}</h2>
      <VisPicker v-model="visibility" class="pick" />
    </aside>

    <section v-if="tasks.length" class="wide panel">
      <div class="panel-head head">
        <h2>{{ uploading ? t('home.uploading') : t('home.uploaded', results.length) }}</h2>
        <span class="grow" />
        <button v-if="!uploading" class="btn quiet sm" @click="clearFinished">{{ t('c.clear') }}</button>
      </div>
      <ul class="list">
        <li v-for="task in tasks" :key="task.id" class="task">
          <span class="clip"><b>{{ task.file.name }}</b></span>
          <span class="muted small num">
            {{ fmtSize(task.file.size) }}<template v-if="task.resumed"> · {{ t('home.resumedFrom', fmtSize(task.resumed)) }}</template>
          </span>
          <span class="state num" :class="{ bad: task.err }">
            <template v-if="task.err">{{ task.err }}</template>
            <Icon v-else-if="task.done" name="check" />
            <template v-else>{{ percent(task.sent, task.file.size) }}%</template>
          </span>
          <button v-if="!task.done" class="btn quiet icon" :title="t('c.cancel')" :aria-label="t('c.cancel')" @click="cancel(task)"><Icon name="close" :size="16" /></button>
          <span v-if="!task.done" class="bar"><i :style="{ scale: `${task.sent / Math.max(1, task.file.size)} 1` }" /></span>
        </li>
      </ul>
    </section>

    <section v-if="results.length" class="wide panel">
      <div v-if="linkable.length" class="formats">
        <div class="strip">
          <button v-for="f in LINK_FORMATS" :key="f.key" :class="{ on: format === f.key }" @click="format = f.key">{{ t(f.label) }}</button>
        </div>
        <button v-if="linkable.length > 1" class="btn sm" @click="copyText(linkable.map(u => linkFor(u, format)).join('\n'))">
          <Icon name="copy" :size="15" />{{ t('c.copyAll') }}
        </button>
      </div>
      <ul class="list">
        <li v-for="u in results" :key="u.name" class="result">
          <VideoThumb :src="u.status === 'processing' ? undefined : u.thumb" :kind="u.kind" />
          <div class="grow">
            <div class="row"><b class="clip">{{ u.orig || u.name }}</b><StatusTag v-if="u.status !== 'ok'" :status="u.status" /></div>
            <p v-if="u.visibility === 'protected' && !state.me" class="hint">{{ t('home.guestProtected') }}</p>
            <p v-else-if="u.visibility === 'protected'" class="hint">{{ t('sl.intro') }}</p>
            <code v-else class="mono link">{{ linkFor(u, format) }}</code>
          </div>
          <div v-if="u.visibility !== 'protected'" class="ops">
            <button class="btn primary sm" @click="copyText(linkFor(u, format))"><Icon name="copy" :size="15" />{{ t('c.copy') }}</button>
            <a class="btn quiet icon" :href="u.player" target="_blank" :title="t('c.open')" :aria-label="t('c.open')"><Icon name="open" :size="16" /></a>
          </div>
          <ShareLinks v-else-if="state.me" class="full" :name="u.name" bare />
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.home { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 28px 40px; }
.home.solo { grid-template-columns: minmax(0, 1fr); }
.home h1 { font-size: 34px; font-weight: 740; font-stretch: 114%; line-height: 1.2; }
.lead { max-width: 60ch; margin: 8px 0 24px; color: var(--ink-2); }
.wide { grid-column: 1 / -1; }
aside h2 { margin-bottom: 12px; }
.pick { grid-template-columns: minmax(0, 1fr); }
@media (min-width: 901px) { aside { padding-top: 97px; } }

.drop {
  position: relative; display: flex; flex-direction: column; justify-content: space-between; width: 100%; min-height: 336px;
  padding: 0; overflow: hidden; border: 1px solid var(--line-strong); border-radius: 14px; background: var(--surface);
  color: var(--ink); text-decoration: none; transition: border-color .15s, background .15s;
}
.drop:hover { border-color: var(--accent); }
.drop:hover .drop-in > svg { color: var(--accent); }
.drop.over { border-color: var(--signal); background: color-mix(in srgb, var(--signal) 5%, var(--surface)); }
.drop > * { pointer-events: none; }
.drop-in { display: grid; justify-items: center; gap: 6px; padding: 72px 24px 16px; text-align: center; }
.drop-in > svg { margin-bottom: 8px; color: var(--ink-2); transition: color .15s; }
.drop-in b { font-size: 20px; font-weight: 650; }
.go { margin-top: 14px; }
.tips { margin-top: 12px; }

.head { margin: 0; padding: 14px 20px; border-bottom: 1px solid var(--line); }
.task { display: grid; grid-template-columns: minmax(0, 1fr) auto auto 34px; align-items: center; gap: 4px 14px; min-height: 58px; }
.task b { font-weight: 550; }
.state { min-width: 44px; text-align: right; color: var(--ok); font-weight: 600; font-size: 14px; }
.state svg { margin-left: auto; }
.state:not(.bad):has(~ .bar) { color: var(--ink); }
.state.bad { grid-column: 3 / -1; color: var(--bad); }
.bar { grid-column: 1 / -1; height: 3px; border-radius: 2px; background: var(--sunken); overflow: hidden; }
.bar i { display: block; height: 100%; background: var(--signal); transform-origin: left; transition: scale .25s; }

.formats { display: flex; align-items: center; gap: 12px; padding: 6px 20px 0 8px; border-bottom: 1px solid var(--line); }
.formats .strip { flex: 1; border: 0; }
.formats .btn { flex: none; margin-bottom: 6px; }
.result { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; }
.result .thumb { width: 104px; flex: none; }
.result .row { flex-wrap: nowrap; }
.link { display: block; margin-top: 3px; color: var(--ink-2); }
.full { flex-basis: 100%; }

@media (max-width: 900px) {
  .home { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .home h1 { font-size: 27px; }
  .drop { min-height: 260px; }
  .drop-in { padding-top: 44px; }
}
@media (max-width: 560px) {
  .task { grid-template-columns: minmax(0, 1fr) auto 34px; }
  .task > .small { display: none; }
  .state.bad { grid-column: 1 / -1; text-align: left; }
  .result .thumb { width: 72px; }
  .result .grow { flex: 1 1 60%; }
  .result .ops { width: 100%; justify-content: flex-start; }
}
</style>
