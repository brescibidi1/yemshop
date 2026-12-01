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
  border-radius:999px;
  color: var(--street-text);
  background: var(--street-surface-subtle);
  font-size: var(--street-type-caption);
  font-weight: 650;
}
.product-badge[data-tone="accent"] { background:var(--street-accent); color:var(--street-black); }
.product-badge[data-tone="success"] { color: var(--street-success); background: var(--street-success-surface); }
.product-badge[data-tone="warning"] { color: var(--street-warning); background: var(--street-warning-surface); }
</style>
