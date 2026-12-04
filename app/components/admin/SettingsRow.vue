<script setup lang="ts">
defineProps<{ label: string; description?: string; value?: string; icon?: string; editing?: boolean; disabled?: boolean; controls?: string }>()
const emit = defineEmits<{ edit: [event: MouseEvent] }>()
</script>

<template>
  <component :is="editing ? 'button' : 'div'" class="settings-row" :type="editing ? 'button' : undefined"
    :disabled="editing ? disabled : undefined" :aria-haspopup="editing ? 'dialog' : undefined" :aria-controls="controls"
    @click="editing && emit('edit', $event)">
    <Icon v-if="icon" :name="icon" mode="svg" class="settings-row-icon" aria-hidden="true" />
    <span class="settings-row-label"><strong>{{ label }}</strong><small v-if="description">{{ description }}</small></span>
    <span v-if="value" class="settings-row-value">{{ value }}</span>
    <slot />
    <Icon v-if="editing" name="solar:alt-arrow-right-linear" class="settings-chevron" mode="svg" aria-hidden="true" />
  </component>
</template>
