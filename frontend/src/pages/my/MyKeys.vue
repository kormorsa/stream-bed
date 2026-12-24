<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { fmtTime } from '../../api'
import Icon from '../../components/Icon.vue'
import { copyText } from '../../clipboard'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'

interface ApiKey {
  key: string; name: string; status: string; created: string
  scopes: string; expires: number; last_used: number; expired: boolean
}
const SCOPES = ['read', 'upload', 'manage'] as const
const keys = ref<ApiKey[]>([])
const loaded = ref(false)
const form = reactive({ name: '', scopes: ['read', 'upload'] as string[], expires_days: 0 })

async function load() { keys.value = await get('/api/me/keys', keys.value); loaded.value = true }
onMounted(load)

async function create() {
  if (await act('/api/me/keys', 'POST', form, t('my.keyCreated'))) { form.name = ''; load() }
}
async function del(k: ApiKey) {
  if (!await ask(t('my.keyConfirmDelete', k.name || k.key.slice(0, 12) + '…'), t('c.delete'), { danger: true })) return
  if (await act(`/api/me/keys/${k.key}`, 'DELETE', undefined, t('ad.deleted'))) load()
}
async function toggle(k: ApiKey) {
  const status = k.status === 'active' ? 'disabled' : 'active'
  if (await act(`/api/me/keys/${k.key}`, 'PATCH', { status }, t(status === 'active' ? 'ad.enabled' : 'my.keyRevoked'))) load()
}
const live = (k: ApiKey) => k.status === 'active' && !k.expired
const day = (v: string | number) => fmtTime(v).slice(0, 10)
</script>

<template>
  <div class="stack">
    <form class="panel pad stack" @submit.prevent="create">
      <div><h2>{{ t('my.newKey') }}</h2><p class="hint">{{ t('my.keysDesc') }}</p></div>
      <div class="fields">
        <div class="field"><label for="kn">{{ t('ad.note') }}</label><input id="kn" v-model="form.name" class="input" :placeholder="t('my.keyName')" /></div>
        <div class="field"><label for="ke">{{ t('my.keyExpiry') }}</label>
          <select id="ke" v-model.number="form.expires_days" class="select"><option :value="0">{{ t('my.keyNoExpiry') }}</option><option v-for="d in [30, 90, 365]" :key="d" :value="d">{{ t('sl.days', d) }}</option></select></div>
      </div>
      <div class="field">
        <span class="label">{{ t('my.keyScopes') }}</span>
        <div class="choices">
          <label v-for="s in SCOPES" :key="s" class="choice">
            <input v-model="form.scopes" type="checkbox" :value="s" />
            <Icon :name="s === 'read' ? 'search' : s === 'upload' ? 'upload' : 'edit'" /><b>{{ t('scope.' + s) }}</b><small>{{ t('scope.' + s + 'Hint') }}</small>
          </label>
        </div>
        <span class="hint">{{ t('my.keyAdminNote') }}</span>
      </div>
      <div><button class="btn primary" :disabled="!form.scopes.length">{{ t('c.create') }}</button></div>
    </form>

    <div class="panel">
      <div v-if="loaded && !keys.length" class="empty"><Icon name="key" :size="34" /><p>{{ t('my.noKeys') }}</p></div>
      <ul class="list">
        <li v-for="k in keys" :key="k.key" class="row">
          <div class="grow key">
            <div class="row"><b>{{ k.name || t('my.unnamed') }}</b>
              <span class="tag" :class="live(k) ? 'ok' : 'bad'">{{ k.status !== 'active' ? t('my.keyRevoked') : k.expired ? t('my.keyExpired') : t('ad.active') }}</span>
              <span class="muted small">{{ k.scopes.split(',').map(s => t('scope.' + s)).join(' · ') }}</span></div>
            <div class="mono clip muted">{{ k.key }}</div>
            <p class="muted small num">{{ t('my.keyCreatedOn', day(k.created)) }} · {{ k.expires ? t('my.keyExpiresOn', day(k.expires)) : t('my.keyNoExpiry') }} · {{ k.last_used ? t('my.keyLastUsed', day(k.last_used)) : t('my.keyNeverUsed') }}</p>
          </div>
          <div class="ops">
            <button class="btn sm" @click="copyText(k.key)"><Icon name="copy" :size="15" />{{ t('c.copy') }}</button>
            <button class="btn quiet sm" @click="toggle(k)">{{ k.status === 'active' ? t('my.keyRevoke') : t('ad.enable') }}</button>
            <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(k)"><Icon name="trash" /></button>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.key { flex: 1 1 300px; }
</style>
