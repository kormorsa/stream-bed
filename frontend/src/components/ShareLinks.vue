<script setup lang="ts">
/**
 * Issue and revoke share links for one `protected` file.
 *
 * Shown in place of the ordinary copy-a-URL box, because for a link-only file
 * those URLs do not work — a share link is the only way in.
 */
import { onMounted, reactive, ref } from 'vue'
import { fmtTime, siteBase, type Share } from '../api'
import { copyText } from '../clipboard'
import { ask } from '../dialog'
import { t } from '../i18n'
import { act, get } from '../remote'
import Icon from './Icon.vue'

const props = defineProps<{ name: string; bare?: boolean }>()

const links = ref<Share[]>([])
const loaded = ref(false)
const busy = ref(false)
const form = reactive({ password: '', expires_in_hours: 0, max_views: 0, note: '' })

const EXPIRY = [
  { v: 0, label: () => t('sl.never') },
  { v: 1, label: () => t('sl.hours', 1) },
  { v: 24, label: () => t('sl.days', 1) },
  { v: 24 * 7, label: () => t('sl.days', 7) },
  { v: 24 * 30, label: () => t('sl.days', 30) },
]

async function load() {
  links.value = (await get<{ items: Share[] }>(`/api/videos/${props.name}/shares`, { items: links.value })).items
  loaded.value = true
}
onMounted(load)

const fullUrl = (s: Share) => siteBase() + s.url
/** Built here, not taken from the API: its snippet is relative, so it only worked on this very site. */
const embed = (s: Share) => `<iframe src="${fullUrl(s)}" width="640" height="360" frameborder="0" allowfullscreen></iframe>`

async function create() {
  busy.value = true
  const made = await act(`/api/videos/${props.name}/shares`, 'POST', { ...form, max_views: Number(form.max_views) || 0 })
  busy.value = false
  if (!made) return
  form.password = ''; form.note = ''
  await load()
  if (made.token) copyText(fullUrl(made))
}

async function revoke(s: Share) {
  if (!await ask(t('sl.revokeConfirm'), t('sl.revoke'), { danger: true })) return
  if (await act(`/api/shares/${s.token}`, 'DELETE', undefined, t('sl.revoked'))) load()
}
</script>

<template>
  <div class="links" :class="{ bare }">
    <p v-if="!bare" class="hint">{{ t('sl.intro') }}</p>

    <form class="new" @submit.prevent="create">
      <div class="field"><label :for="`pw-${name}`">{{ t('sl.password') }}</label><input :id="`pw-${name}`" v-model="form.password" class="input sm" maxlength="200" autocomplete="off" /></div>
      <div class="field"><label :for="`ex-${name}`">{{ t('sl.expires') }}</label>
        <select :id="`ex-${name}`" v-model.number="form.expires_in_hours" class="select sm"><option v-for="c in EXPIRY" :key="c.v" :value="c.v">{{ c.label() }}</option></select></div>
      <div class="field"><label :for="`mv-${name}`">{{ t('sl.maxViews') }}</label><input :id="`mv-${name}`" v-model.number="form.max_views" class="input sm" type="number" min="0" :title="t('sl.countHint')" /></div>
      <div class="field"><label :for="`nt-${name}`">{{ t('sl.note') }}</label><input :id="`nt-${name}`" v-model="form.note" class="input sm" maxlength="200" /></div>
      <button class="btn primary sm" :disabled="busy"><Icon name="link" :size="15" />{{ t('sl.create') }}</button>
    </form>

    <p v-if="loaded && !links.length" class="hint">{{ t('sl.empty') }}</p>
    <ul v-else class="issued">
      <li v-for="s in links" :key="s.token" :class="{ dead: s.state !== 'ok' }">
        <div class="grow">
          <code class="mono">{{ fullUrl(s) }}</code>
          <p class="muted small num">
            <b v-if="s.note">{{ s.note }} · </b>
            <span v-if="s.state === 'expired'" class="tag bad">{{ t('sl.stateExpired') }}</span>
            <span v-if="s.state === 'exhausted'" class="tag bad">{{ t('sl.stateExhausted') }}</span>
            <template v-if="s.has_password">{{ t('sl.hasPassword') }} · </template>
            {{ s.max_views ? t('sl.viewsUsed', s.views, s.max_views) : t('sl.viewsCount', s.views) }}
            · {{ s.expires ? t('sl.expiresOn', fmtTime(s.expires)) : t('sl.never') }}
          </p>
        </div>
        <div class="ops">
          <button class="btn sm" @click="copyText(fullUrl(s))"><Icon name="copy" :size="15" />{{ t('c.copy') }}</button>
          <button class="btn quiet sm" @click="copyText(embed(s))">{{ t('tab.iframe') }}</button>
          <button class="btn quiet danger sm" @click="revoke(s)">{{ t('sl.revoke') }}</button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.links { display: grid; gap: 14px; padding: 16px; border-radius: var(--r); background: var(--bg); }
.links.bare { padding: 0; background: none; }
.new { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 12px; align-items: end; }
.new .btn { min-height: 34px; }
.issued { margin: 0; padding: 0; list-style: none; }
.issued li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; padding: 10px 0; border-top: 1px solid var(--line); }
.issued .grow { flex: 1 1 260px; }
.issued p { margin-top: 2px; }
.dead code { color: var(--ink-3); text-decoration: line-through; }
</style>
