<script setup lang="ts">
defineProps<{ to: string; label: string; compactLabel?: string }>()
</script>

<template>
  <NuxtLink :to="to" :aria-label="label" class="workspace-primary">
    <Icon name="ph:plus-bold" aria-hidden="true" />
    <span :class="{ 'workspace-action-wide':compactLabel }">{{ label }}</span>
    <span v-if="compactLabel" class="workspace-action-compact" aria-hidden="true">{{ compactLabel }}</span>
  </NuxtLink>
</template>
