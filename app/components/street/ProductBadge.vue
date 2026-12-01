<script setup lang="ts">
withDefaults(defineProps<{ tone?: 'neutral' | 'accent' | 'success' | 'warning' }>(), { tone: 'neutral' })
</script>

<template>
  <span class="product-badge" :data-tone="tone"><slot /></span>
</template>

<style scoped>
.product-badge {
  display: inline-block;
  width: fit-content;
  padding: var(--street-space-1) var(--street-space-2);
  border-radius: var(--street-radius-sm);
  color: var(--street-text);
  background: var(--street-surface-subtle);
  font-size: var(--street-type-caption);
  font-weight: 650;
}
.product-badge[data-tone="accent"] { background: var(--street-accent); }
.product-badge[data-tone="success"] { color: var(--street-success); background: var(--street-success-surface); }
.product-badge[data-tone="warning"] { color: var(--street-warning); background: var(--street-warning-surface); }
</style>
