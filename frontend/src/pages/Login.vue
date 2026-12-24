<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ensureSite, loadSite, setToken, state } from '../api'
import BrandMark from '../components/BrandMark.vue'
import { langHeader, t } from '../i18n'

const router = useRouter()
const mode = ref<'login' | 'register'>('login')
const username = ref('')
const password = ref('')
const password2 = ref('')
const remember = ref(false)
const err = ref('')
const busy = ref(false)

// ---- captcha ----
const capSvg = ref('')
const capId = ref('')
const capInput = ref('')
const capLoading = ref(false)

async function newCaptcha() {
  capLoading.value = true
  capInput.value = ''
  try {
    const j = await (await fetch('/api/captcha', { headers: langHeader() })).json()
    capId.value = j.id
    capSvg.value = j.svg
  } catch { capSvg.value = '' } finally { capLoading.value = false }
}

// entering the register tab for the first time pulls a challenge
watch(mode, m => {
  err.value = ''
  if (m === 'register' && !capSvg.value) newCaptcha()
})

const post = (path: string, body: unknown) => fetch(path, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...langHeader() },
  body: JSON.stringify(body),
})

async function submit() {
  const signUp = mode.value === 'register'
  err.value = ''
  if (signUp && password.value !== password2.value) { err.value = t('lg.mismatch'); return }
  busy.value = true
  try {
    const res = signUp
      ? await post('/api/register', { username: username.value, password: password.value, captchaId: capId.value, captcha: capInput.value })
      : await post('/api/login', { username: username.value, password: password.value, remember: remember.value })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) {
      err.value = j.error || t(signUp ? 'lg.regFailed' : 'lg.failed')
      if (signUp) newCaptcha()      // every challenge is single-use, so always re-issue
      return
    }
    setToken(j.token)
    await loadSite()
    router.push(!signUp && j.role === 'admin' ? '/admin' : '/my')
  } catch { err.value = t('home.netError') } finally { busy.value = false }
}

onMounted(ensureSite)
</script>

<template>
  <form class="login" @submit.prevent="submit">
    <BrandMark class="mark" />
    <h1>{{ mode === 'register' ? t('lg.signUp') : t('lg.signIn') }}</h1>
    <p class="muted">{{ t('lg.subtitle') }}</p>

    <div v-if="state.conf?.allow_register" class="strip">
      <button type="button" :class="{ on: mode === 'login' }" @click="mode = 'login'">{{ t('lg.signIn') }}</button>
      <button type="button" :class="{ on: mode === 'register' }" @click="mode = 'register'">{{ t('lg.signUp') }}</button>
    </div>

    <div class="field">
      <label for="u">{{ t('lg.username') }}</label>
      <input id="u" v-model="username" class="input" autocomplete="username" autofocus required />
      <span v-if="mode === 'register'" class="hint">{{ t('lg.usernameHint') }}</span>
    </div>
    <div class="field">
      <label for="p">{{ t('lg.password') }}</label>
      <input id="p" v-model="password" class="input" type="password" required
             :autocomplete="mode === 'register' ? 'new-password' : 'current-password'" />
      <span v-if="mode === 'register'" class="hint">{{ t('lg.passwordHint') }}</span>
    </div>

    <template v-if="mode === 'register'">
      <div class="field">
        <label for="p2">{{ t('lg.confirm') }}</label>
        <input id="p2" v-model="password2" class="input" type="password" autocomplete="new-password" required />
      </div>
      <div class="field">
        <label for="cap">{{ t('lg.captcha') }}</label>
        <div class="cap">
          <button type="button" class="cap-img" :disabled="capLoading" :title="t('lg.captchaRefresh')" @click="newCaptcha">
            <span v-if="capSvg" v-html="capSvg" /><span v-else class="muted small">{{ t('c.loading') }}</span>
          </button>
          <input id="cap" v-model="capInput" class="input" inputmode="numeric" autocomplete="off" :placeholder="t('lg.captchaAnswer')" />
        </div>
        <span class="hint">{{ t('lg.captchaHint') }}</span>
      </div>
    </template>
    <label v-else class="switch"><input v-model="remember" type="checkbox" /><i />{{ t('lg.remember') }}</label>

    <p v-if="err" class="err" role="alert">{{ err }}</p>
    <button class="btn primary" type="submit" :disabled="busy">
      {{ busy ? t(mode === 'register' ? 'lg.signingUp' : 'lg.signingIn') : t(mode === 'register' ? 'lg.signUp' : 'lg.signIn') }}
    </button>
  </form>
</template>

<style scoped>
.login { display: grid; gap: 18px; width: min(380px, 100%); margin: 32px auto 0; }
.mark { width: 40px; height: 40px; color: var(--accent); }
.login > p { margin-top: -14px; }
.err { margin: 0 !important; color: var(--bad); font-size: 14px; }
.btn { min-height: 42px; }
.cap { display: flex; gap: 10px; align-items: center; }
.cap-img { flex: none; min-width: 128px; min-height: 56px; padding: 0; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--r); background: #fff; color: #465654; }
.cap-img:hover { border-color: var(--accent); }
</style>
