<script setup lang="ts">
defineProps<{ state: 'available' | 'limited' | 'unavailable' | 'confirm' }>()
const { t } = useI18n()
const icons = {
  available: 'ph:check-circle-fill',
  limited: 'ph:clock',
  unavailable: 'ph:minus-circle',
  confirm: 'ph:question',
}
</script>

<template>
  <span class="availability" :data-state="state">
    <Icon :name="icons[state]" class="street-icon street-icon-small" aria-hidden="true" />
    {{ t(`foundation.availability.${state}`) }}
  </span>
</template>

<style scoped>
.availability { display: inline-flex; align-items: center; gap: var(--street-space-2); font-size: var(--street-type-small); }
.availability[data-state="available"] { color: var(--street-success); }
.availability[data-state="limited"] { color: var(--street-warning); }
.availability[data-state="unavailable"] { color: var(--street-error); }
.availability[data-state="confirm"] { color: var(--street-info); }
</style>
