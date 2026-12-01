<script setup lang="ts">
withDefaults(defineProps<{
  icon: string
  label: string
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'destructive' | 'quiet'
  size?: 'small' | 'medium' | 'large'
  disabled?: boolean
  loading?: boolean
}>(), { variant: 'ghost' })
</script>

<template>
  <StreetButton class="street-icon-button" :variant="variant" :size="size" :icon="icon" :disabled="disabled" :loading="loading" :aria-label="label" />
</template>
