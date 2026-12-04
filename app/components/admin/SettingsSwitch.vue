<script setup lang="ts">
const props = defineProps<{ label: string; hint?: string; enabled: boolean; disabled?: boolean; pending?: boolean }>()
const emit = defineEmits<{ change: [value: boolean] }>()
const hintId = useId()
const titleId = useId()
</script>

<template>
  <button type="button" role="switch" class="settings-switch" :aria-labelledby="titleId"
    :aria-describedby="hint ? hintId : undefined" :aria-checked="enabled" :aria-disabled="disabled || pending || undefined"
    :aria-busy="pending || undefined" @click="!props.disabled && !pending && emit('change', !enabled)">
    <span class="settings-row-label"><strong :id="titleId">{{ label }}</strong><small v-if="hint" :id="hintId">{{ hint }}</small></span>
    <span class="settings-track" aria-hidden="true"><span /></span>
  </button>
</template>
