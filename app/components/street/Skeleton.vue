<script setup lang="ts">
withDefaults(defineProps<{ shape?: 'line' | 'media' | 'control' }>(), { shape: 'line' })
</script>

<template>
  <span class="skeleton" :data-shape="shape" aria-hidden="true" />
</template>

<style scoped>
.skeleton { display: block; border-radius: var(--street-radius-sm); background: var(--street-surface-subtle); }
.skeleton[data-shape="line"] { height: .8rem; width: var(--street-skeleton-width, 72%); }
.skeleton[data-shape="media"] { width: 100%; aspect-ratio: var(--street-skeleton-ratio, 5 / 4); border-radius: var(--street-radius-media); }
.skeleton[data-shape="control"] { width: var(--street-skeleton-width, 7rem); height: var(--street-control-height); }
</style>
