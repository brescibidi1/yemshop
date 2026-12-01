<script setup lang="ts">
const props = defineProps<{ label: string; disabled?: boolean }>()
const value = defineModel<string>()
const { t } = useI18n()
const field = useTemplateRef<{ focus: () => void }>('field')

function clear() {
  value.value = ''
  field.value?.focus()
}
</script>

<template>
  <StreetTextInput ref="field" v-model="value" type="search" icon="ph:magnifying-glass" :label="props.label" :disabled="props.disabled">
    <template #trailing>
      <StreetIconButton v-if="value && !disabled" class="street-search-clear" size="small" icon="ph:x-bold" :label="t('foundation.controls.clear')" @click="clear" />
    </template>
  </StreetTextInput>
</template>

<style scoped>
.street-search-clear { margin-inline-end: calc(-1 * var(--street-space-3)); }
</style>
