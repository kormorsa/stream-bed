<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { fmtSize, state } from '../../api'
import Icon from '../../components/Icon.vue'
import { ask, askText } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'

interface User { id: number; username: string; role: string; status: string; daily_limit: number; created: string; videos: number; used: number }
const users = ref<User[]>([])
const form = reactive({ username: '', password: '', role: 'uploader', daily_limit: 0 })

const load = async () => { users.value = await get('/api/admin/users', users.value) }
onMounted(load)

async function create() {
  if (!await act('/api/admin/users', 'POST', form, t('ad.userCreated'))) return
  Object.assign(form, { username: '', password: '', role: 'uploader', daily_limit: 0 })
  load()
}
async function patch(u: User, change: Record<string, unknown>, done: string) {
  if (await act(`/api/admin/users/${u.id}`, 'PATCH', change, done)) load()
}
async function setRole(u: User) {
  const up = u.role !== 'admin'
  const sure = await ask(t(up ? 'ad.confirmPromote' : 'ad.confirmDemote', u.username), t(up ? 'ad.promote' : 'ad.demote'), { danger: !up })
  if (sure) patch(u, { role: up ? 'admin' : 'uploader' }, t('ad.roleSwitched'))
}
async function resetPassword(u: User) {
  const password = await askText(t('ad.resetPw'), t('ad.resetPw'), { label: t('ad.resetPwPrompt', u.username), type: 'password' })
  if (password) patch(u, { password }, t('ad.pwReset'))
}
async function del(u: User) {
  if (!await ask(t('ad.confirmDelUser', u.username), t('c.delete'), { danger: true })) return
  if (await act(`/api/admin/users/${u.id}`, 'DELETE', undefined, t('ad.deleted'))) load()
}
</script>

<template>
  <div class="stack">
    <form class="panel pad stack" @submit.prevent="create">
      <div><h2>{{ t('ad.createUser') }}</h2><p class="hint">{{ t('ad.createUserHint') }}</p></div>
      <div class="fields">
        <div class="field"><label for="uu">{{ t('lg.username') }}</label><input id="uu" v-model="form.username" class="input" autocomplete="off" required /></div>
        <div class="field"><label for="up">{{ t('lg.password') }}</label><input id="up" v-model="form.password" class="input" type="password" autocomplete="new-password" required /></div>
        <div class="field"><label for="ur">{{ t('ad.role') }}</label><select id="ur" v-model="form.role" class="select"><option value="uploader">{{ t('ad.roleUploader') }}</option><option value="admin">{{ t('ad.roleAdmin') }}</option></select></div>
        <div class="field"><label for="ul">{{ t('ad.dailyLimit') }}</label><input id="ul" v-model.number="form.daily_limit" class="input" type="number" min="0" /></div>
      </div>
      <div><button class="btn primary">{{ t('c.create') }}</button></div>
    </form>

    <div class="panel table-wrap">
      <table class="tbl">
        <thead><tr><th>{{ t('lg.username') }}</th><th class="r hide-m">{{ t('ad.videos') }}</th><th class="r hide-m">{{ t('ad.used') }}</th><th class="r hide-m">{{ t('ad.limit') }}</th><th class="r"><span class="sr">{{ t('ad.actions') }}</span></th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td><div class="row"><b>{{ u.username }}</b>
              <span v-if="u.role === 'admin'" class="tag accent">{{ t('ad.roleAdmin') }}</span>
              <span v-if="u.status !== 'active'" class="tag bad">{{ t('ad.inactive') }}</span></div></td>
            <td class="r num hide-m">{{ u.videos }}</td><td class="r num hide-m">{{ fmtSize(u.used) }}</td><td class="r num hide-m">{{ u.daily_limit || '—' }}</td>
            <td><div class="ops">
              <button class="btn quiet sm" @click="setRole(u)">{{ t(u.role === 'admin' ? 'ad.demote' : 'ad.promote') }}</button>
              <button class="btn quiet sm" @click="resetPassword(u)">{{ t('ad.resetPw') }}</button>
              <button class="btn quiet sm" @click="patch(u, { status: u.status === 'active' ? 'disabled' : 'active' }, t(u.status === 'active' ? 'ad.disabled' : 'ad.enabled'))">{{ t(u.status === 'active' ? 'ad.disable' : 'ad.enable') }}</button>
              <button class="btn quiet danger icon" :disabled="u.id === state.me?.id" :title="t('c.delete')" :aria-label="t('c.delete')" @click="del(u)"><Icon name="trash" /></button>
            </div></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.fields { grid-template-columns: repeat(auto-fit, minmax(min(100%, 176px), 1fr)); }
@media (max-width: 720px) { .ops { flex-wrap: wrap; } }
</style>
