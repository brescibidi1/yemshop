<script setup lang="ts">
import type { gsap } from 'gsap'
import type { RouteLocationRaw } from 'vue-router'
import { streetMotion } from '~/data/street-motion'

const props = withDefaults(defineProps<{
  name: string
  image?: string
  to: RouteLocationRaw
  description?: string
  variant?: 'standard' | 'expressive'
  tone?: 'sand' | 'accent' | 'cream'
  objectPosition?: string
  fit?: 'contain' | 'cover'
  offsetX?: string
  offsetY?: string
  scale?: number
  placeholder?: string
  motion?: boolean
}>(), { variant: 'standard', tone: 'sand', objectPosition: 'center', offsetX: '0%', offsetY: '0%', scale: 1 })
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const art = useTemplateRef<HTMLElement>('art')
let context: gsap.Context | undefined

onMounted(() => {
  const visual = art.value
  const card = visual?.closest('a')
  if (!props.motion || !visual || !card) return
  context = $gsap.context(() => {
    const media = $gsap.matchMedia(visual)
    media.add('(hover: hover) and (prefers-reduced-motion: no-preference)', () => {
      const listeners = new AbortController()
      const options = { signal: listeners.signal }
      const lift = $gsap.to(visual, { y: -7, duration: streetMotion.duration.standard, ease: streetMotion.ease.standard, paused: true })
      const update = () => {
        if (card.matches(':hover, :focus-visible')) lift.play()
        else lift.reverse()
      }
      card.addEventListener('pointerenter', update, options)
      card.addEventListener('pointerleave', update, options)
      card.addEventListener('focus', update, options)
      card.addEventListener('blur', update, options)
      return () => listeners.abort()
    })
    return () => media.revert()
  }, visual)
})
onUnmounted(() => context?.revert())
</script>

<template>
  <NuxtLink :to="to" class="category-card" :data-variant="variant" :data-tone="tone">
    <div class="category-visual" aria-hidden="true">
      <div ref="art" class="category-art">
        <img
          v-if="image"
          :src="image"
          alt=""
          width="512"
          height="512"
          loading="lazy"
          :style="{ objectFit: fit ?? (variant === 'expressive' ? 'contain' : 'cover'), objectPosition, translate: offsetX + ' ' + offsetY, scale }"
        >
        <span v-else-if="placeholder && variant === 'expressive'" class="category-volume" />
      </div>
    </div>
    <div class="category-caption">
      <h3 class="street-h4">{{ name }}</h3>
      <p v-if="description" class="street-body-small">{{ description }}</p>
      <span class="category-action">{{ t('foundation.refinement.categoryAction') }} <Icon name="ph:arrow-up-right" class="street-icon street-icon-small" aria-hidden="true" /></span>
      <span v-if="placeholder && !image" class="street-caption category-placeholder">{{ placeholder }}</span>
    </div>
  </NuxtLink>
</template>

<style scoped>
.category-card { position: relative; isolation: isolate; display: grid; color: var(--street-text); }
.category-card[data-variant="standard"] {
  grid-template-columns: minmax(4rem, 30%) minmax(0, 1fr);
  align-items: center;
  gap: var(--street-space-3);
  padding-block: var(--street-space-3);
  border-block-start: var(--street-line) solid var(--street-control-border);
}
.category-card[data-variant="standard"] .category-visual { overflow: hidden; border-radius: var(--street-radius); background: var(--street-surface-subtle); }
.category-card[data-variant="standard"] img { width: 100%; height: auto; aspect-ratio: 1; }
.category-caption { display: grid; gap: var(--street-space-1); min-width: 0; padding-block: var(--street-space-1); }
.category-action { display: inline-flex; align-items: center; gap: var(--street-space-1); justify-self: start; font-size: var(--street-type-label); font-weight: 700; text-decoration: underline; text-underline-offset: .22em; }
.category-card:hover .category-action { text-decoration-thickness: .13em; }
.category-card[data-variant="expressive"] {
  overflow: hidden;
  align-items: end;
  min-height: clamp(14rem, 28vw, 27rem);
  padding: clamp(1rem, 3vw, 2.5rem);
  border-radius: var(--street-radius-media);
  background: var(--street-surface-subtle);
}
.category-card[data-variant="expressive"][data-tone="accent"] { background: var(--street-accent); }
.category-card[data-variant="expressive"][data-tone="cream"] { background: var(--street-page); }
[data-variant="expressive"] .category-caption { width: min(52%, 29ch); }
[data-variant="expressive"] h3 { font-size: var(--street-type-h2); overflow-wrap: anywhere; }
[data-variant="expressive"] .category-visual {
  position: absolute;
  z-index: -1;
  inset: 0 0 0 41%;
  display: grid;
  align-items: center;
  overflow: hidden;
}
[data-variant="expressive"] .category-visual::before {
  content: '';
  position: absolute;
  inset: 12% -12% -27% 12%;
  border: 1px solid currentColor;
  border-radius: 50% 50% 0 0;
  opacity: .25;
}
[data-variant="expressive"] .category-art { display: grid; place-items: center; position: relative; width: 100%; height: 100%; }
[data-variant="expressive"] .category-art img { width: 100%; height: 100%; max-height: 23rem; }
.category-volume {
  width: 69%;
  aspect-ratio: 1.7;
  transform: translate(2%, 10%) rotate(-20deg);
  border: var(--street-line) dashed var(--street-text);
  border-radius: 60% 25% 30% 30%;
  background: var(--street-sand);
  box-shadow: -.5rem .8rem 0 var(--street-accent-ink);
}
.category-placeholder { margin-block-start: var(--street-space-2); font-weight: 650; }
@media (max-width: 520px) {
  [data-variant="expressive"] .category-caption { width: min(58%, 29ch); }
}
</style>
