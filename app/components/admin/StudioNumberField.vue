<script setup lang="ts">
import { studioAmount, studioMoney } from '~~/shared/product-studio'
defineProps<{ label: string; currency?: boolean }>()
const value = defineModel<number | null>({ required:true })
const raw = ref('')
const { t } = useI18n()
watch(value, amount => {
  if (amount === null) raw.value = ''
  else if (!Number.isNaN(amount)) raw.value = studioMoney.format(amount)
}, { immediate:true })
function update(text?: string) {
  raw.value = text ?? ''
  value.value = raw.value.trim() ? studioAmount(raw.value) ?? Number.NaN : null
}
</script>
<template>
  <StreetTextInput :model-value="raw" appearance="workspace" :label="label" :suffix="currency ? 'FCFA' : undefined"
    inputmode="numeric" :error="Number.isNaN(value) ? t('config.numberError') : undefined" @update:model-value="update" />
</template>
