<script setup lang="ts">
defineProps<{ tone?: 'positive' | 'attention' | 'neutral' }>()
</script>

<template><span class="settings-status" :data-tone="tone || 'neutral'"><slot /></span></template>
