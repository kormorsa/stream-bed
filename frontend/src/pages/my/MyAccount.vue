<script setup lang="ts">
import { reactive, ref } from 'vue'
import { setToken, state, type Visibility } from '../../api'
import VisPicker from '../../components/VisPicker.vue'
import { t } from '../../i18n'
import { act } from '../../remote'
import { toast } from '../../toast'

const saving = ref(false)
async function setDefault(vis: Visibility) {
  saving.value = true
  const ok = await act('/api/me', 'PATCH', { default_visibility: vis }, t('c.saved'))
  saving.value = false
  if (ok && state.me) state.me.default_visibility = vis
}

const pw = reactive({ old: '', password: '', again: '' })
async function changePassword() {
  if (pw.password !== pw.again) return toast(t('lg.mismatch'), false)
  if (!await act('/api/me/password', 'POST', { old: pw.old, password: pw.password }, t('my.pwChanged'))) return
  setToken('')
  state.me = null                 // the page notices and moves on to the sign-in form
}
</script>

<template>
  <div class="stack">
    <section class="panel pad">
      <div class="panel-head"><h2>{{ t('vis.default') }}</h2><p class="hint">{{ t('vis.defaultHint') }}</p></div>
      <VisPicker :model-value="state.me?.default_visibility || 'public'" :disabled="saving" @update:model-value="setDefault" />
      <p class="hint more">{{ t('vis.warning') }}</p>
    </section>

    <form class="panel pad" @submit.prevent="changePassword">
      <div class="panel-head"><h2>{{ t('my.changePassword') }}</h2></div>
      <input type="text" autocomplete="username" :value="state.me?.username" hidden />
      <div class="stack narrow">
        <div class="field"><label for="po">{{ t('my.oldPassword') }}</label><input id="po" v-model="pw.old" class="input" type="password" autocomplete="current-password" required /></div>
        <div class="field"><label for="pn">{{ t('my.newPassword') }}</label><input id="pn" v-model="pw.password" class="input" type="password" autocomplete="new-password" required /></div>
        <div class="field"><label for="pa">{{ t('my.confirmNew') }}</label><input id="pa" v-model="pw.again" class="input" type="password" autocomplete="new-password" required /></div>
        <div><button class="btn primary">{{ t('my.changePassword') }}</button></div>
      </div>
    </form>
  </div>
</template>

<style scoped>
.more { margin-top: 14px; max-width: 78ch; }
.narrow { max-width: 360px; gap: 16px; }
</style>
