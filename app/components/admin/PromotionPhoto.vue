<script setup lang="ts">
const props = defineProps<{ src: string | null }>()
const failed = ref(false)
watch(() => props.src, () => { failed.value = false })
</script>
<template>
  <div class="promo-photo"><img v-if="src && !failed" :src="src" alt="" loading="lazy" @error="failed = true"><Icon v-else name="solar:gallery-linear" aria-hidden="true" /></div>
</template>
