<script setup lang="ts">
/** A play triangle with a stream running through it. */
import { useId } from 'vue'
const id = useId()
</script>

<template>
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <mask :id="id">
      <path fill="#fff" d="M4.5 3.7v16.6a1.3 1.3 0 0 0 1.97 1.12l14-8.3a1.3 1.3 0 0 0 0-2.24l-14-8.3A1.3 1.3 0 0 0 4.5 3.7Z" />
      <path fill="none" stroke="#000" stroke-width="1.7"
            d="M2 9.6c2.6-1.7 4.6 1.6 7.2 0s4.6-1.7 7.2 0 4 1 6 0M2 15c2.6-1.7 4.6 1.6 7.2 0s4.6-1.7 7.2 0" />
    </mask>
    <rect width="24" height="24" fill="currentColor" :mask="`url(#${id})`" />
  </svg>
</template>
