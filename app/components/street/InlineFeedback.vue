<script setup lang="ts">
defineProps<{ tone: 'success' | 'error' | 'warning' | 'info' }>()
const icons = {
  success: 'ph:check-circle-fill',
  error: 'ph:x-circle',
  warning: 'ph:warning',
  info: 'ph:info',
}
</script>

<template>
  <div class="inline-feedback" :data-tone="tone" :role="tone === 'error' ? 'alert' : 'status'">
    <Icon :name="icons[tone]" class="street-icon" aria-hidden="true" />
    <span><slot /></span>
  </div>
</template>

<style scoped>
.inline-feedback { display: flex; align-items: start; gap: var(--street-space-2); padding: var(--street-space-3); border-radius: var(--street-radius); font-size: var(--street-type-small); }
.inline-feedback .street-icon { margin-top: .04em; }
.inline-feedback[data-tone="success"] { color: var(--street-success); background: var(--street-success-surface); }
.inline-feedback[data-tone="error"] { color: var(--street-error); background: var(--street-error-surface); }
.inline-feedback[data-tone="warning"] { color: var(--street-warning); background: var(--street-warning-surface); }
.inline-feedback[data-tone="info"] { color: var(--street-info); background: var(--street-info-surface); }
</style>
