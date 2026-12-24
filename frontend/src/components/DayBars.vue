<script setup lang="ts">
/** Uploads per day for the last fourteen days. */
import { computed } from 'vue'
import { fmtSize } from '../api'
import { t } from '../i18n'

export interface DayStat { date: string; count: number; size: number }
const props = defineProps<{ byDay: DayStat[] }>()

/**
 * The API only lists days that had uploads. Plotting those side by side would
 * draw three scattered days as three consecutive ones, so fill the gaps.
 */
const days = computed(() => {
  const seen = new Map(props.byDay.map(d => [d.date, d]))
  return Array.from({ length: 14 }, (_, i) => {
    const date = new Date(Date.now() - (13 - i) * 86400_000).toISOString().slice(0, 10)
    return seen.get(date) || { date, count: 0, size: 0 }
  })
})
const peak = computed(() => Math.max(...days.value.map(d => d.count)))
/** Clean axis: 0, half and a round top at or above the peak. */
const top = computed(() => {
  const p = Math.max(2, peak.value)
  const mag = 10 ** Math.floor(Math.log10(p))
  return [1, 2, 4, 6, 10].map(k => k * mag).find(v => v >= p && v % 2 === 0) || p + (p % 2)
})
const peakAt = computed(() => days.value.findIndex(d => d.count === peak.value))
</script>

<template>
  <figure class="bars">
    <div class="plot">
      <span v-for="v in [top, top / 2, 0]" :key="v" class="grid num" :style="{ bottom: `${(v / top) * 100}%` }"><small>{{ v }}</small></span>
      <div class="cols">
        <span v-for="(d, i) in days" :key="d.date" class="col" tabindex="0" role="img"
              :aria-label="t('st.barTip', d.date, d.count, fmtSize(d.size))">
          <i :style="{ height: `${(d.count / top) * 100}%` }"><b v-if="peak && i === peakAt" class="num">{{ d.count }}</b></i>
          <span class="tip" :class="{ left: i > 9, right: i < 4 }"><b class="num">{{ t('st.uploadsN', d.count) }}</b>{{ d.date }} · {{ d.count ? fmtSize(d.size) : '0' }}</span>
        </span>
      </div>
    </div>
    <div class="xs num" aria-hidden="true"><small v-for="(d, i) in days" :key="d.date" :class="{ odd: i % 2 === 0, sparse: i % 4 !== 1 }">{{ d.date.slice(5) }}</small></div>
    <details>
      <summary>{{ t('st.asTable') }}</summary>
      <table class="tbl num">
        <thead><tr><th>{{ t('st.date') }}</th><th class="r">{{ t('st.uploads') }}</th><th class="r">{{ t('ad.size') }}</th></tr></thead>
        <tbody><tr v-for="d in days" :key="d.date"><td>{{ d.date }}</td><td class="r">{{ d.count }}</td><td class="r">{{ d.count ? fmtSize(d.size) : '0' }}</td></tr></tbody>
      </table>
    </details>
  </figure>
</template>

<style scoped>
.bars { margin: 0; }
.plot { position: relative; height: 180px; margin: 24px 0 0 34px; }
.grid { position: absolute; inset-inline: 0; border-top: 1px solid var(--line); }
.grid small { position: absolute; right: 100%; top: 0; translate: -8px -50%; font-size: 12px; color: var(--ink-3); }
.cols { position: absolute; inset: 0; display: flex; }
.col { position: relative; flex: 1; display: flex; align-items: flex-end; justify-content: center; }
.col i { position: relative; width: min(24px, calc(100% - 4px)); border-radius: 4px 4px 0 0; background: var(--chart); }
.col:is(:hover, :focus-visible) i { filter: brightness(1.15); }
.col:is(:hover, :focus-visible)::before { content: ''; position: absolute; inset: 0; background: var(--ink); opacity: .05; }
.col i b { position: absolute; bottom: 100%; left: 50%; translate: -50% -3px; font: 600 12px/1.2 var(--font); color: var(--ink-2); }
.tip {
  position: absolute; bottom: calc(100% + 4px); left: 50%; translate: -50% 0; z-index: 2; padding: 7px 11px; border-radius: var(--r-sm);
  background: var(--ink); color: var(--bg); font-size: 12px; line-height: 1.45; white-space: nowrap; opacity: 0; pointer-events: none;
}
.tip b { display: block; font-size: 14px; }
.tip.left { left: auto; right: 0; translate: 0; }
.tip.right { left: 0; translate: 0; }
.col:is(:hover, :focus-visible) .tip { opacity: 1; }
.xs { display: flex; margin: 7px 0 0 34px; }
.xs small { flex: 1; min-width: 0; display: flex; justify-content: center; font-size: 12px; color: var(--ink-3); white-space: nowrap; }
.xs .odd { visibility: hidden; }
details { margin-top: 14px; font-size: 13px; color: var(--ink-3); }
summary { cursor: pointer; width: fit-content; }
details .tbl { margin-top: 8px; max-width: 420px; color: var(--ink); }
details .tbl :is(td, th) { padding: 6px 12px; }
@media (max-width: 720px) { .xs .sparse { visibility: hidden; } }
</style>
