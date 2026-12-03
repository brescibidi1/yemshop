<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ label: string }>()
const value = defineModel<string>({ required: true })
const id = useId()
</script>

<template>
  <div class="street-field" data-appearance="workspace">
    <label class="street-label" :for="id">{{ label }}</label>
    <div class="street-control urban-textarea">
      <textarea v-bind="$attrs" :id="id" v-model="value" rows="4" />
    </div>
  </div>
</template>
