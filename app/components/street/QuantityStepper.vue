<script setup lang="ts">
import type { gsap } from 'gsap'

withDefaults(defineProps<{ label: string; min?: number; max?: number; disabled?: boolean }>(), { min: 1, max: Infinity })
const quantity = defineModel<number>({ required: true })
const emit = defineEmits<{ step: [delta: -1 | 1] }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const digit = useTemplateRef<HTMLElement>('digit')
let context: gsap.Context | undefined
let pulse: gsap.core.Timeline | undefined

onMounted(() => {
  if (!$gsap || !root.value || !digit.value) return
  context = $gsap.context(() => {
    const media = $gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      pulse = $gsap.timeline({ paused:true }).fromTo(digit.value, { y:4, opacity:.64 }, { y:0, opacity:1, duration:.19, ease:'power2.out', immediateRender:false })
      return () => { pulse = undefined }
    })
    return () => media.revert()
  }, root.value)
})
watch(quantity, () => pulse?.restart(), { flush:'post' })
onUnmounted(() => context?.revert())
</script>

<template>
  <div ref="root" class="street-field">
    <span class="street-label">{{ label }}</span>
    <div class="quantity-control" role="group" :aria-label="label" :data-disabled="disabled || undefined">
      <StreetIconButton class="quantity-button" icon="ph:minus" :label="t('foundation.controls.decrease')" :disabled="disabled || quantity <= min" @click="quantity = Math.max(min, quantity - 1); emit('step', -1)" />
      <output class="quantity-value" aria-live="polite"><span ref="digit">{{ quantity }}</span></output>
      <StreetIconButton class="quantity-button" icon="ph:plus" :label="t('foundation.controls.increase')" :disabled="disabled || quantity >= max" @click="quantity = Math.min(max, quantity + 1); emit('step', 1)" />
    </div>
  </div>
</template>

<style scoped>
.quantity-control { display:inline-grid; grid-template-columns:44px minmax(1.75rem,auto) 44px; align-items:center; justify-self:start; gap:0; }
.quantity-control :deep(.quantity-button) { position:relative; isolation:isolate; width:44px; height:44px; min-height:44px; border:0; border-radius:50%; background:transparent; color:var(--street-text); }
.quantity-control :deep(.quantity-button)::before { content:""; position:absolute; inset:6px; z-index:-1; border-radius:50%; background:var(--street-surface-subtle); }
.quantity-control :deep(.quantity-button:enabled:hover) { background:transparent; color:var(--street-accent-ink); }
.quantity-control :deep(.quantity-button:enabled:hover)::before { background:var(--street-accent-soft); }
.quantity-control :deep(.quantity-button:disabled) { background:transparent; color:var(--street-text-muted); opacity:.58; }
.quantity-value { display:grid; place-items:center; padding-inline:.15rem; font-variant-numeric:tabular-nums; font-size:.95rem; font-weight:750; color:var(--street-text); }
</style>
