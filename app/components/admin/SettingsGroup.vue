<script setup lang="ts">
defineProps<{ title: string; icon: string }>()
const heading = useId()
</script>

<template>
  <section class="settings-group" :aria-labelledby="heading">
    <header class="settings-group-heading">
      <span class="settings-group-icon"><Icon :name="icon" mode="svg" aria-hidden="true" /></span>
      <h2 :id="heading">{{ title }}</h2>
      <slot name="status" />
    </header>
    <slot />
  </section>
</template>
