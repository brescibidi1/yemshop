<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{ label: string; options: ReadonlyArray<{ value: string; label?: string; disabled?: boolean }>; disabled?: boolean; swatches?: boolean; error?: string; required?: boolean; appearance?: 'product' }>()
const selected = defineModel<string>()
const group = useId()
const root = useTemplateRef<HTMLElement>('root')
const { $gsap } = useNuxtApp()
let context: gsap.Context | undefined
let reduced: MediaQueryList | undefined

onMounted(() => {
  if (props.appearance !== 'product' || !$gsap || !root.value) return
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  context = $gsap.context(() => {}, root.value)
})
watch(selected, () => {
  const surface = root.value?.querySelector('input:checked + span')
  if (!surface || !context || reduced?.matches) return
  context.add(() => $gsap.fromTo(surface, { opacity:.72 }, { opacity:1, duration:.18, overwrite:true, clearProps:'opacity' }))
}, { flush:'post' })
onUnmounted(() => context?.revert())
const retailSwatches: Record<string, string> = { Noir: '#222', Blanc: '#fff', Marron: '#664637', 'Écru et noir': 'linear-gradient(145deg,#e9ddc8 50%,#212121 50%)', 'Crème et orange': 'linear-gradient(145deg,#e9d4b0 50%,#ff5a00 50%)' }
</script>

<template>
  <fieldset ref="root" class="size-selector" :data-product="appearance === 'product' || undefined" :data-swatches="swatches || undefined" :disabled="disabled" :aria-describedby="error ? group + '-error' : undefined">
    <legend class="street-label" :class="{ 'size-legend-with-action': $slots['label-action'] }">
      <span class="size-legend-row">
        <span>{{ label }} <span v-if="appearance === 'product' && swatches && selected" class="size-selected-name">· {{ options.find(option => option.value === selected)?.label ?? selected }}</span></span>
        <slot name="label-action" />
      </span>
    </legend>
    <div class="size-options">
      <label v-for="option in options" :key="option.value">
        <input v-model="selected" class="sr-only" type="radio" :name="group" :value="option.value" :disabled="option.disabled" :required="required" :aria-invalid="error ? true : undefined">
        <span><span v-if="swatches && retailSwatches[option.value]" class="size-swatch" :style="{ background: retailSwatches[option.value] }" aria-hidden="true" /><span :class="{ 'sr-only': appearance === 'product' && swatches && retailSwatches[option.value] }">{{ option.label ?? option.value }}</span><Icon v-if="appearance !== 'product' && selected === option.value" name="ph:check-bold" class="street-icon street-icon-small" aria-hidden="true" /></span>
      </label>
    </div>
    <p v-if="error" :id="group + '-error'" class="street-field-message size-error" data-invalid><Icon name="ph:warning-circle" class="street-icon street-icon-small" aria-hidden="true" />{{ error }}</p>
  </fieldset>
</template>

<style scoped>
.size-legend-with-action { width:100%; }
.size-legend-with-action .size-legend-row { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0 .65rem; }
.size-options { display: flex; flex-wrap: wrap; gap: var(--street-space-2); margin-top: var(--street-space-2); }
.size-options label > span {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--street-space-1);
  min-width: 2.75rem;
  min-height: var(--street-control-small);
  padding-inline: .35rem;
  border: var(--street-line) solid var(--street-control-border);
  border-radius: 999px;
  background: var(--street-page);
  cursor: pointer;
}
input:checked + span { background: var(--street-accent-soft); color: var(--street-accent-ink); border-color: var(--street-accent-ink); }
input:focus-visible + span { outline: var(--street-line-focus) solid var(--street-focus); outline-offset: 3px; }
input:enabled:not(:checked):hover + span { background: var(--street-surface-subtle); }
input[aria-invalid="true"]:enabled:not(:checked) + span { border-color: var(--street-error); }
input:disabled + span { color: var(--street-disabled); background: var(--street-disabled-surface); border-style: dashed; cursor: not-allowed; text-decoration: line-through; }
.size-error { margin-block-start: var(--street-space-2); }
.size-swatch { width:1.05rem; aspect-ratio:1; border:1px solid #71685f80; border-radius:5px; }
[data-product] .size-options { gap:.25rem; margin-top:.45rem; }
[data-product] .size-options label > span {
  position:relative; isolation:isolate; min-width:44px; min-height:44px; padding-inline:.35rem;
  border:0; border-radius:.45rem; background:transparent; font:700 .82rem/1.2 var(--street-font-body);
}
[data-product] .size-options label > span::before {
  content:''; position:absolute; z-index:-1; inset:2px; border-radius:.45rem;
  background:var(--street-surface-subtle); transition:background-color .15s ease;
}
[data-product] .size-options input:checked + span { color:var(--street-black); background:transparent; }
[data-product] .size-options input:checked + span::before { background:var(--street-accent); }
[data-product] .size-options input:enabled:not(:checked):hover + span,
[data-product] .size-options input:disabled + span { background:transparent; }
[data-product] .size-options input:enabled:not(:checked):hover + span::before { background:var(--street-action-quiet-hover); }
[data-product] .size-options input[aria-invalid=true]:not(:checked) + span::before { box-shadow:inset 0 0 0 1px var(--street-error); }
[data-product] .size-options input:focus-visible + span { outline-offset:-1px; }
[data-product][data-swatches] .size-options label > span:has(.size-swatch)::before { display:none; }
[data-product] .size-swatch { width:1.65rem; border-radius:50%; }
[data-product] input:checked + span .size-swatch { outline:2px solid var(--street-accent-ink); outline-offset:3px; }
[data-product] input:disabled + span .size-swatch { opacity:.5; }
.size-selected-name { margin-inline-start:.18rem; color:var(--street-text-muted); font-weight:550; text-transform:none; }
@media(prefers-reduced-motion:reduce) { [data-product] .size-options label > span::before { transition:none; } }
</style>
