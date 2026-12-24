<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, ensureSite, setToken, state } from './api'
import AppDialog from './components/AppDialog.vue'
import BrandMark from './components/BrandMark.vue'
import Icon from './components/Icon.vue'
import { LOCALES, locale, setLocale, t } from './i18n'
import { theme, toggleTheme } from './theme'
import { toastOk, toastText, toastVisible } from './toast'
import { overall, uploading } from './uploads'

const router = useRouter()
const route = useRoute()
const title = computed(() => state.conf?.title || 'stream-bed')
const brand = computed(() => title.value.split('·')[0].trim() || 'stream-bed')
const otherLocale = computed(() => LOCALES.find(l => l.id !== locale.value)!)

const menuOpen = ref(false)
watch(() => route.fullPath, () => { menuOpen.value = false })
watch(title, v => { document.title = v }, { immediate: true })

/** Inject admin-provided custom code into the SPA (styles/meta to head, scripts to body). */
watch(() => state.conf, c => {
  if (!c || (window as any).__vhInjected) return
  ;(window as any).__vhInjected = true
  for (const [html, target] of [[c.custom_head, document.head], [c.footer_code, document.body]] as const) {
    if (html) target.appendChild(document.createRange().createContextualFragment(html))
  }
})

async function logout() {
  await router.push('/')
  if (route.path !== '/') return            // a page with unsaved work said no
  await api('/api/logout', { method: 'POST' }).catch(() => {})
  setToken('')
  state.me = null
}

onMounted(ensureSite)
</script>

<template>
  <div class="site">
    <a class="skip" href="#main">{{ t('nav.skip') }}</a>
    <header class="top">
      <div class="wrap top-in">
        <RouterLink to="/" class="brand"><BrandMark />{{ brand }}</RouterLink>

        <nav id="nav" class="nav" :class="{ open: menuOpen }">
          <RouterLink to="/">{{ t('nav.home') }}</RouterLink>
          <RouterLink v-if="state.conf?.explore_public" to="/explore">{{ t('nav.explore') }}</RouterLink>
          <RouterLink v-if="state.conf?.stats_public || state.me" to="/stats">{{ t('nav.stats') }}</RouterLink>
          <template v-if="state.me">
            <RouterLink to="/my" :class="{ on: route.name === 'my' }">{{ t('nav.mine') }}</RouterLink>
            <RouterLink v-if="state.me.role === 'admin'" to="/admin" :class="{ on: route.name === 'admin' }">{{ t('nav.admin') }}</RouterLink>
          </template>
        </nav>

        <div class="tools">
          <button class="btn quiet sm" :lang="otherLocale.id" @click="setLocale(otherLocale.id)">{{ otherLocale.label }}</button>
          <button class="btn quiet icon" :title="t(theme === 'dark' ? 'nav.light' : 'nav.dark')"
                  :aria-label="t(theme === 'dark' ? 'nav.light' : 'nav.dark')" @click="toggleTheme">
            <Icon :name="theme === 'dark' ? 'sun' : 'moon'" />
          </button>
          <button v-if="state.me" class="btn quiet sm who" :title="t('nav.logout')" @click="logout">
            <span class="clip hide-m">{{ state.me.username }}</span><Icon name="logout" :size="17" /><span class="sr">{{ t('nav.logout') }}</span>
          </button>
          <RouterLink v-else-if="state.checked" class="btn sm" to="/login">{{ t('nav.login') }}</RouterLink>
          <button class="btn quiet icon burger" :aria-label="t('nav.menu')" aria-controls="nav"
                  :aria-expanded="menuOpen" @click="menuOpen = !menuOpen">
            <Icon :name="menuOpen ? 'close' : 'menu'" :size="20" />
          </button>
        </div>
      </div>
      <div class="flow" :class="{ on: uploading }" aria-hidden="true"><i :style="{ scale: `${overall} 1` }" /></div>
    </header>

    <main id="main" class="wrap main">
      <div v-if="state.conf?.notice_status && state.conf?.notice" class="note site-html notice" v-html="state.conf.notice" />
      <div v-if="state.conf?.ad_top" class="slot site-html" v-html="state.conf.ad_top_info" />
      <RouterView />
      <div v-if="state.conf?.ad_bot" class="slot site-html" v-html="state.conf.ad_bot_info" />
    </main>

    <footer class="foot">
      <div class="wrap row">
        <span>{{ title }}</span>
        <span class="grow" />
        <RouterLink v-if="state.conf?.terms" to="/terms">{{ t('terms.link') }}</RouterLink>
      </div>
    </footer>

    <AppDialog />
    <div class="toast" :class="{ show: toastVisible, bad: !toastOk }" role="status">
      <Icon :name="toastOk ? 'check' : 'warn'" />{{ toastText }}
    </div>
  </div>
</template>

<style scoped>
.site { display: flex; flex-direction: column; min-height: 100vh; }
.skip { position: absolute; left: 16px; top: -60px; z-index: 60; padding: 8px 14px; border-radius: var(--r); background: var(--accent); color: var(--on-accent); }
.skip:focus { top: 10px; }

.top { position: sticky; top: 0; z-index: 40; background: var(--surface); }
.top-in { display: flex; align-items: center; gap: 28px; height: var(--header); }
.brand {
  display: flex; align-items: center; gap: 9px; flex: none; color: var(--ink); text-decoration: none;
  font-size: 18px; font-weight: 720; font-stretch: 112%;
}
.brand svg { color: var(--accent); }
.nav { display: flex; align-self: stretch; gap: 4px; flex: 1; min-width: 0; }
.nav a {
  position: relative; display: flex; align-items: center; padding: 0 11px;
  color: var(--ink-3); font-size: 14.5px; font-weight: 550; text-decoration: none; white-space: nowrap;
}
.nav a:hover { color: var(--ink); }
.nav a:is(.router-link-exact-active, .on) { color: var(--ink); }
.nav a:is(.router-link-exact-active, .on)::after {
  content: ''; position: absolute; inset: auto 11px -1px; height: 2px; background: var(--signal); z-index: 1;
}
.tools { display: flex; align-items: center; gap: 2px; margin-left: auto; }
.who { max-width: 200px; }
.burger { display: none; }

/* The header's hairline doubles as the progress of whatever is uploading. */
.flow { height: 1px; background: var(--line); transition: height .2s; }
.flow i { display: block; height: 100%; background: var(--signal); transform-origin: left; scale: 0 1; opacity: 0; transition: scale .3s, opacity .4s; }
.flow.on { height: 3px; }
.flow.on i { opacity: 1; }

.notice { margin-bottom: 24px; display: block; }
.slot { margin: 0 auto 24px; text-align: center; }
.slot:last-child { margin: 40px auto 0; }

.foot { border-top: 1px solid var(--line); padding: 20px 0; font-size: 13px; color: var(--ink-3); }
.foot a { color: inherit; }

.toast {
  position: fixed; left: 50%; bottom: 28px; z-index: 80; display: flex; align-items: center; gap: 9px;
  max-width: min(520px, calc(100vw - 32px)); padding: 11px 18px 11px 14px; border-radius: var(--r);
  background: var(--ink); color: var(--bg); font-size: 14px; font-weight: 500; box-shadow: var(--shadow);
  translate: -50% 16px; opacity: 0; pointer-events: none; transition: opacity .18s, translate .18s;
}
.toast.show { opacity: 1; translate: -50% 0; }
.toast svg { flex: none; }
.toast.bad { background: var(--bad); color: var(--surface); }

@media (max-width: 760px) {
  .top-in { gap: 8px; }
  .tools { gap: 0; }
  .burger { display: inline-flex; }
  .nav {
    display: none; position: absolute; inset: var(--header) 0 auto; flex-direction: column; gap: 0;
    padding: 6px 0 10px; background: var(--surface); border-bottom: 1px solid var(--line); box-shadow: var(--shadow);
  }
  .nav.open { display: flex; }
  .nav a { padding: 12px 20px; font-size: 16px; }
  .nav a:is(.router-link-exact-active, .on)::after { inset: 10px auto 10px 0; width: 3px; height: auto; }
}
</style>
