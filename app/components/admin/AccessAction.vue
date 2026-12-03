<script setup lang="ts">
defineProps<{ to?: string; pending?: boolean; submit?: boolean; disabled?: boolean; variant?: 'secondary' }>()
</script>

<template>
  <NuxtLink v-if="to" :to="to" class="access-action" :data-variant="variant">
    <span><slot /></span>
  </NuxtLink>
  <button v-else :type="submit ? 'submit' : 'button'" :disabled="disabled || pending" :aria-busy="pending || undefined" class="access-action" :data-variant="variant">
    <span><slot /></span>
  </button>
</template>
