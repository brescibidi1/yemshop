<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; name: string; option: string; disabled?: boolean }>()
const selected = defineModel<string>()
</script>

<template>
  <label class="street-choice street-choice-radio">
    <input v-bind="$attrs" v-model="selected" class="sr-only" type="radio" :name="name" :value="option" :disabled="disabled">
    <span class="street-choice-mark" aria-hidden="true" />
    <span>{{ label }}</span>
  </label>
</template>
