<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import Icon from '../../components/Icon.vue'
import { ask } from '../../dialog'
import { t } from '../../i18n'
import { act, get } from '../../remote'

interface IpRule { id: number; ip: string; note: string }
interface HashBlack { sha256: string; note: string }
const rules = ref<IpRule[]>([])
const hashes = ref<HashBlack[]>([])
const rule = reactive({ ip: '', note: '' })
const hash = reactive({ sha256: '', note: '' })

const loadRules = async () => { rules.value = await get('/api/admin/iprules', rules.value) }
const loadHashes = async () => { hashes.value = await get('/api/admin/hashblack', hashes.value) }
onMounted(() => { loadRules(); loadHashes() })

async function addRule() {
  if (await act('/api/admin/iprules', 'POST', rule, t('ad.added'))) { rule.ip = ''; rule.note = ''; loadRules() }
}
async function delRule(r: IpRule) {
  if (!await ask(t('ad.confirmDelRule', r.ip), t('c.delete'), { danger: true })) return
  if (await act(`/api/admin/iprules/${r.id}`, 'DELETE', undefined, t('ad.deleted'))) loadRules()
}
async function addHash() {
  if (await act('/api/admin/hashblack', 'POST', hash, t('ad.added'))) { hash.sha256 = ''; hash.note = ''; loadHashes() }
}
async function delHash(h: HashBlack) {
  if (!await ask(t('ad.confirmDelHash'), t('c.delete'), { danger: true, body: h.note })) return
  if (await act(`/api/admin/hashblack/${h.sha256}`, 'DELETE', undefined, t('ad.deleted'))) loadHashes()
}
</script>

<template>
  <div class="stack">
    <section class="panel">
      <form class="top" @submit.prevent="addRule">
        <div class="full"><h2>{{ t('ad.ipRules') }}</h2><p class="hint">{{ t('ad.ipRulesHint') }}</p></div>
        <input v-model="rule.ip" class="input" :placeholder="t('ad.ipOrRange')" :aria-label="t('ad.ipOrRange')" required />
        <input v-model="rule.note" class="input" :placeholder="t('ad.note')" :aria-label="t('ad.note')" />
        <button class="btn">{{ t('ad.add') }}</button>
      </form>
      <ul class="list">
        <li v-if="!rules.length" class="muted">{{ t('ad.noRules') }}</li>
        <li v-for="r in rules" :key="r.id" class="row"><code class="mono">{{ r.ip }}</code><span class="muted small grow">{{ r.note }}</span>
          <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="delRule(r)"><Icon name="trash" /></button></li>
      </ul>
    </section>

    <section class="panel">
      <form class="top" @submit.prevent="addHash">
        <div class="full"><h2>{{ t('ad.hashBlack') }}</h2><p class="hint">{{ t('ad.hashBlackHint') }}</p></div>
        <input v-model="hash.sha256" class="input" :placeholder="t('ad.hashPlaceholder')" :aria-label="t('ad.hashPlaceholder')" required />
        <input v-model="hash.note" class="input" :placeholder="t('ad.note')" :aria-label="t('ad.note')" />
        <button class="btn">{{ t('ad.add') }}</button>
      </form>
      <ul class="list">
        <li v-if="!hashes.length" class="muted">{{ t('ad.noRecords') }}</li>
        <li v-for="h in hashes" :key="h.sha256" class="row"><code class="mono" :title="h.sha256">{{ h.sha256.slice(0, 24) }}…</code><span class="muted small grow">{{ h.note }}</span>
          <button class="btn quiet danger icon" :title="t('c.delete')" :aria-label="t('c.delete')" @click="delHash(h)"><Icon name="trash" /></button></li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.top { display: grid; grid-template-columns: 1.2fr 1fr auto; gap: 14px 10px; padding: 18px 20px; border-bottom: 1px solid var(--line); }
.full { grid-column: 1 / -1; }
@media (max-width: 720px) { .top { grid-template-columns: minmax(0, 1fr); padding: 16px; } }
</style>
