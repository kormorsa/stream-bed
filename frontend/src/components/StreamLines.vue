<script setup lang="ts">
/** The stream from the logo, laid out as a bed. It only flows when something is. */
defineProps<{ flowing?: boolean }>()
const wave = (y: number, a: number, w: number) => {
  let d = `M${-w * 2} ${y}`
  for (let x = -w * 2; x < 1200; x += w) d += `q${w / 4} ${-a} ${w / 2} 0t${w / 2} 0`
  return d
}
const LINES = [
  { y: 22, a: 11, w: 200, o: .3 }, { y: 44, a: 14, w: 260, o: .48 },
  { y: 68, a: 12, w: 200, o: .68 }, { y: 92, a: 15, w: 260, o: .9 },
]
</script>

<template>
  <svg class="stream" :class="{ flowing }" viewBox="0 0 900 112" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path v-for="(l, i) in LINES" :key="i" :d="wave(l.y, l.a, l.w)" :opacity="l.o"
          :style="{ '--w': `${l.w}px`, '--t': `${2.6 + i * .7}s` }" />
  </svg>
</template>

<style scoped>
.stream { width: 100%; height: 112px; color: var(--line-strong); transition: color .4s; }
.stream path { fill: none; stroke: currentColor; stroke-width: 1.5; vector-effect: non-scaling-stroke; animation: drift var(--t) linear infinite paused; }
.stream.flowing { color: var(--signal); }
.stream.flowing path { animation-play-state: running; }
@keyframes drift { to { transform: translateX(var(--w)); } }
</style>
