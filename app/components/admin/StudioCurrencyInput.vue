<script setup lang="ts">
import { studioAmount, studioMoney } from '~~/shared/product-studio'
defineProps<{ label: string; error?: string }>()
const value = defineModel<string>({ required: true })

function format() {
  const amount = studioAmount(value.value)
  if (amount !== null) value.value = studioMoney.format(amount)
}
</script>

<template>
  <StreetTextInput v-model="value" :label="label" :error="error" appearance="workspace"
    suffix="FCFA" inputmode="numeric" autocomplete="off" @blur="format" />
</template>
