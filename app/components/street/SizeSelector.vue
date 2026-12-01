<script setup lang="ts">
defineProps<{ label: string; options: ReadonlyArray<{ value: string; label?: string; disabled?: boolean }>; disabled?: boolean; error?: string; required?: boolean }>()
const selected = defineModel<string>()
const group = useId()
</script>

<template>
  <fieldset class="size-selector" :disabled="disabled" :aria-describedby="error ? group + '-error' : undefined">
    <legend class="street-label">{{ label }}</legend>
    <div class="size-options">
      <label v-for="option in options" :key="option.value">
        <input v-model="selected" class="sr-only" type="radio" :name="group" :value="option.value" :disabled="option.disabled" :required="required" :aria-invalid="error ? true : undefined">
        <span>{{ option.label ?? option.value }}<Icon v-if="selected === option.value" name="ph:check-bold" class="street-icon street-icon-small" aria-hidden="true" /></span>
      </label>
    </div>
    <p v-if="error" :id="group + '-error'" class="street-field-message size-error" data-invalid><Icon name="ph:warning-circle" class="street-icon street-icon-small" aria-hidden="true" />{{ error }}</p>
  </fieldset>
</template>

<style scoped>
.size-options { display: flex; flex-wrap: wrap; gap: var(--street-space-2); margin-top: var(--street-space-2); }
.size-options label > span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--street-space-1);
  min-width: 3.25rem;
  min-height: var(--street-control-height);
  padding-inline: .35rem;
  border: var(--street-line) solid var(--street-control-border);
  border-radius: var(--street-radius);
  background: var(--street-surface);
  cursor: pointer;
}
input:checked + span { background: var(--street-action); color: var(--street-on-action); border-color: var(--street-action); }
input:focus-visible + span { outline: var(--street-line-focus) solid var(--street-focus); outline-offset: 3px; }
input:enabled:not(:checked):hover + span { background: var(--street-page); }
input[aria-invalid="true"]:enabled:not(:checked) + span { border-color: var(--street-error); }
input:disabled + span { color: var(--street-disabled); background: var(--street-disabled-surface); border-style: dashed; cursor: not-allowed; text-decoration: line-through; }
.size-error { margin-block-start: var(--street-space-2); }
</style>
