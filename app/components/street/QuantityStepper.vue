<script setup lang="ts">
withDefaults(defineProps<{ label: string; min?: number; max?: number; disabled?: boolean }>(), { min: 1, max: Infinity })
const quantity = defineModel<number>({ required: true })
const { t } = useI18n()
</script>

<template>
  <div class="street-field">
    <span class="street-label">{{ label }}</span>
    <div class="quantity-control" role="group" :aria-label="label" :data-disabled="disabled || undefined">
      <StreetIconButton icon="ph:minus" :label="t('foundation.controls.decrease')" :disabled="disabled || quantity <= min" @click="quantity = Math.max(min, quantity - 1)" />
      <output class="quantity-value" aria-live="polite">{{ quantity }}</output>
      <StreetIconButton icon="ph:plus" :label="t('foundation.controls.increase')" :disabled="disabled || quantity >= max" @click="quantity = Math.min(max, quantity + 1)" />
    </div>
  </div>
</template>

<style scoped>
.quantity-control {
  display: inline-grid;
  grid-template-columns: auto minmax(3rem, auto) auto;
  align-items: center;
  justify-self: start;
  border: var(--street-line) solid var(--street-control-border);
  border-radius: var(--street-radius);
  background: var(--street-surface);
}
.quantity-control :deep(button) { border-radius: var(--street-radius-sm); }
.quantity-value { display: grid; place-items: center; align-self: stretch; border-inline: var(--street-line) solid var(--street-border); font-variant-numeric: tabular-nums; font-weight: 700; }
.quantity-control[data-disabled] { color: var(--street-disabled); background: var(--street-disabled-surface); }
</style>
