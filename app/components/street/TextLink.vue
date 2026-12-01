<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

withDefaults(defineProps<{
  to: RouteLocationRaw
  external?: boolean
  variant?: 'primary' | 'secondary' | 'quiet'
  disabled?: boolean
  loading?: boolean
}>(), { variant: 'primary' })
</script>

<template>
  <span v-if="disabled || loading" class="street-link" :data-variant="variant" role="link" aria-disabled="true" :aria-busy="loading || undefined">
    <slot />
  </span>
  <NuxtLink v-else class="street-link" :data-variant="variant" :to="to" :external="external"><slot /></NuxtLink>
</template>
