<script setup lang="ts">
defineProps<{ label: string }>()
const open = defineModel<boolean>({ default:false })

function sync(event: Event) {
  open.value = (event.currentTarget as HTMLDetailsElement).open
}
</script>

<template>
  <details class="studio-disclosure" :open="open" @toggle="sync">
    <summary>{{ label }}<Icon name="ph:caret-down" aria-hidden="true" /></summary>
    <div class="studio-disclosure-body"><slot /></div>
  </details>
</template>
