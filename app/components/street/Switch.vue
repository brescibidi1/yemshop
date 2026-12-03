<script setup lang="ts">
defineOptions({ inheritAttrs:false })
defineProps<{ label: string; disabled?: boolean; compact?: boolean; hint?: string }>()
const hintId = useId()
const checked = defineModel<boolean>({ default:false })
</script>

<template>
  <label class="street-choice retail-switch" :data-compact="compact || undefined">
    <input v-bind="$attrs" v-model="checked" type="checkbox" role="switch" class="sr-only" :disabled="disabled" :aria-describedby="hint ? hintId : undefined">
    <span class="retail-switch-track" aria-hidden="true" />
    <span class="retail-switch-copy">{{ label }}<small v-if="hint" :id="hintId">{{ hint }}</small></span>
  </label>
</template>

<style scoped>
.retail-switch-track { display:flex; align-items:center; padding:3px; width:2.65rem; height:1.45rem; border-radius:999px; background:var(--street-control-border); }
.retail-switch-track::before { content:""; width:1.05rem; aspect-ratio:1; border-radius:50%; background:var(--street-white); transition:translate .16s ease; }
input:checked + .retail-switch-track { background:var(--street-accent); }
input:checked + .retail-switch-track::before { translate:1.12rem; }
input:focus-visible + .retail-switch-track { outline:2px solid var(--street-focus); outline-offset:2px; }
input:disabled + .retail-switch-track { opacity:.55; }
@media(prefers-reduced-motion:reduce) { .retail-switch-track::before { transition:none; } }
.retail-switch[data-compact] { min-height:44px; width:fit-content; gap:11px; }
.retail-switch[data-compact] .retail-switch-track { flex:none; width:35px; height:19px; }
.retail-switch[data-compact] .retail-switch-track::before { width:13px; }
.retail-switch[data-compact] input:checked + .retail-switch-track::before { translate:16px; }
.retail-switch[data-compact] .retail-switch-copy { display:grid; gap:2px; font-size:13px; font-weight:750; }
.retail-switch-copy small { font-size:11px; font-weight:500; color:var(--street-text-muted); }
</style>
