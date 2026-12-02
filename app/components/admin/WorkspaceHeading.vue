<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="workspace-section-heading">
    <h2><span class="workspace-stripes" aria-hidden="true" />{{ title }}</h2>
    <slot />
  </div>
</template>
