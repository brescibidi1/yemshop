<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
const open = defineModel<boolean>({ required: true })
</script>

<template>
  <StreetDialog v-model="open" :title="title" :description="description" placement="end">
    <slot />
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </StreetDialog>
</template>
