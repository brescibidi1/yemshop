<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; disabled?: boolean }>()
const checked = defineModel<boolean>()
</script>

<template>
  <label class="street-choice">
    <input v-bind="$attrs" v-model="checked" class="sr-only" type="checkbox" :disabled="disabled">
    <span class="street-choice-mark" aria-hidden="true"><Icon name="ph:check-bold" class="street-icon street-icon-small" /></span>
    <span>{{ label }}</span>
  </label>
</template>
