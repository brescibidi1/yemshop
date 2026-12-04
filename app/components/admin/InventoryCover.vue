<script setup lang="ts">
const props = defineProps<{ src: string | null }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>

<template>
  <span class="inventory-photo" aria-hidden="true">
    <img v-if="src && !failed" :src="src" alt="" loading="lazy" decoding="async" @error="failed = true">
    <Icon v-else name="solar:gallery-linear" mode="svg" />
  </span>
</template>
