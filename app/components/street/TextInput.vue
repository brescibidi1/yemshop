<script setup lang="ts">
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  label: string
  hint?: string
  error?: string
  icon?: string
  prefix?: string
  suffix?: string
  type?: 'text' | 'email' | 'tel' | 'search' | 'password' | 'url'
  disabled?: boolean
}>(), { type: 'text' })
const value = defineModel<string>()
const id = useId()
const input = useTemplateRef<HTMLInputElement>('input')
const description = computed(() => props.error || props.hint)
defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <div class="street-field">
    <label class="street-label" :for="id">{{ label }}</label>
    <div class="street-control" :data-invalid="error ? '' : undefined" :data-disabled="disabled ? '' : undefined">
      <Icon v-if="icon" :name="icon" class="street-icon" aria-hidden="true" />
      <span v-if="prefix" :id="id + '-prefix'" class="street-affix">{{ prefix }}</span>
      <input
        v-bind="$attrs"
        :id="id"
        ref="input"
        v-model="value"
        :type="type"
        :disabled="disabled"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="[prefix && id + '-prefix', suffix && id + '-suffix', description && id + '-message'].filter(Boolean).join(' ') || undefined"
      >
      <span v-if="suffix" :id="id + '-suffix'" class="street-affix">{{ suffix }}</span>
      <slot name="trailing" />
    </div>
    <p v-if="description" :id="id + '-message'" class="street-field-message" :data-invalid="error ? '' : undefined">
      <Icon v-if="error" name="ph:warning-circle" class="street-icon street-icon-small" aria-hidden="true" />
      {{ description }}
    </p>
  </div>
</template>
