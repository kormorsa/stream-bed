<script setup lang="ts">
/** Visibility as three explained options — for choosing before the fact. */
import { useId } from 'vue'
import type { Visibility } from '../api'
import { t } from '../i18n'
import { VIS } from '../visibility'
import Icon from './Icon.vue'

defineProps<{ disabled?: boolean }>()
const model = defineModel<Visibility>({ required: true })
const name = useId()
</script>

<template>
  <div class="choices" role="radiogroup">
    <label v-for="v in VIS" :key="v.id" class="choice">
      <input v-model="model" type="radio" :name="name" :value="v.id" :disabled="disabled" />
      <Icon :name="v.icon" />
      <b>{{ t(v.label) }}</b>
      <small>{{ t(v.hint) }}</small>
    </label>
  </div>
</template>
