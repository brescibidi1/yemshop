<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description?: string
  icon?: string
  variant?: 'compact' | 'illustrated'
  illustration?: string
  illustrationAlt?: string
  placeholder?: string
}>(), { variant: 'compact' })
</script>

<template>
  <div class="empty-state" :data-variant="variant">
    <div v-if="variant === 'illustrated' && (illustration || placeholder || $slots.illustration)" class="empty-art">
      <slot name="illustration">
        <img v-if="illustration" :src="illustration" :alt="illustrationAlt ?? ''" width="320" height="240" loading="lazy">
        <span v-else class="street-caption empty-placeholder">{{ placeholder }}</span>
      </slot>
    </div>
    <div class="empty-copy">
      <Icon v-if="icon" :name="icon" class="street-icon" aria-hidden="true" />
      <p class="street-h4">{{ title }}</p>
      <p v-if="description" class="street-body-small street-muted">{{ description }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty-state { padding: var(--street-space-5); border: var(--street-line) solid var(--street-border); border-radius: var(--street-radius); background: var(--street-surface); }
.empty-copy { display: grid; align-content: center; justify-items: start; gap: var(--street-space-2); }
.empty-copy .street-icon { width: var(--street-icon-lg); height: var(--street-icon-lg); }
.empty-state[data-variant="illustrated"] { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--street-space-5); }
.empty-state[data-variant="illustrated"]:has(.empty-art) { grid-template-columns: minmax(0, .85fr) minmax(0, 1fr); }
.empty-art { display: grid; place-items: center; min-height: 9rem; background: var(--street-page); border-radius: var(--street-radius-media); overflow: hidden; }
.empty-art img { width: 100%; max-height: 15rem; object-fit: contain; }
.empty-placeholder { display: grid; place-items: center; width: min(80%, 10rem); aspect-ratio: 1.5; padding: var(--street-space-2); border: var(--street-line) dashed var(--street-control-border); border-radius: var(--street-radius); background: var(--street-surface-subtle); text-align: center; }
@media (max-width: 580px) {
  .empty-state[data-variant="illustrated"]:has(.empty-art) { grid-template-columns: 1fr; }
}
</style>
