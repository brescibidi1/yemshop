<script setup lang="ts">
import type { gsap } from 'gsap'
import type { Piece } from '~/data/lookbook'

defineProps<{ pieces: Piece[]; title: string }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const id = useId()
const rail = useTemplateRef<HTMLElement>('rail')
const progress = useTemplateRef<HTMLElement>('progress')
const overflow = ref(false)
const atStart = ref(true)
const atEnd = ref(false)
const dragging = ref(false)
let pointer: { id: number; x: number; y: number; start: number } | undefined
let suppress = false
let context: gsap.Context | undefined
let reduced: MediaQueryList | undefined
let observer: ResizeObserver | undefined
let tween: gsap.core.Tween | undefined
let progressTo: gsap.QuickToFunc | undefined

function sync() {
  const el = rail.value
  if (!el) return
  const range = el.scrollWidth - el.clientWidth
  overflow.value = range > 2
  atStart.value = el.scrollLeft <= 2
  atEnd.value = range - el.scrollLeft <= 2
  const ratio = range > 2 ? Math.min(1, Math.max(0, el.scrollLeft / range)) : 0
  if (progressTo && !reduced?.matches) progressTo(ratio * 100)
  else if (progress.value) progress.value.style.transform = `translateX(${ratio * 100}%)`
}
function stop() {
  tween?.kill()
  tween = undefined
  rail.value?.style.removeProperty('scroll-snap-type')
}
function go(offset: number) {
  const el = rail.value
  if (!el) return
  const left = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, offset))
  stop()
  if (!context || reduced?.matches) { el.scrollLeft = left; return }
  el.style.scrollSnapType = 'none'
  context.add(() => {
    tween = $gsap.to(el, { scrollLeft:left, duration:.32, ease:'power2.out', onComplete:() => { stop(); sync() } })
  })
}
function cardStep() {
  const cards = rail.value?.children
  return cards && cards.length >= 2 ? (cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft : 0
}
function step(direction: number) {
  const el = rail.value
  const width = cardStep()
  if (!el || !width) return
  const index = direction > 0 ? Math.floor((el.scrollLeft + 2) / width) + 1 : Math.ceil((el.scrollLeft - 2) / width) - 1
  go(index * width)
}
function down(event: PointerEvent) {
  suppress = false
  const target = event.target as HTMLElement
  if (event.pointerType !== 'mouse' || event.button !== 0 || !rail.value || !overflow.value
    || target.closest('button, [data-multiple] .gallery-viewport')) return
  stop()
  pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, start:rail.value.scrollLeft }
}
function move(event: PointerEvent) {
  const el = rail.value
  if (!el || pointer?.id !== event.pointerId) return
  const dx = event.clientX - pointer.x
  if (!dragging.value && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - pointer.y))) return
  if (!dragging.value) {
    dragging.value = true
    suppress = true
    el.style.scrollSnapType = 'none'
    el.setPointerCapture(event.pointerId)
  }
  el.scrollLeft = pointer.start - dx
}
function up(event: PointerEvent) {
  if (pointer?.id !== event.pointerId || !rail.value) return
  pointer = undefined
  if (!dragging.value) return
  dragging.value = false
  const width = cardStep()
  if (width) go(Math.round(rail.value.scrollLeft / width) * width)
  else stop()
}
function suppressNavigation(event: MouseEvent) {
  if (!suppress || !event.detail) return
  event.preventDefault()
  event.stopPropagation()
  suppress = false
}
function keys(event: KeyboardEvent) {
  if (!overflow.value || event.target !== rail.value || !['ArrowLeft','ArrowRight'].includes(event.key)) return
  event.preventDefault()
  step(event.key === 'ArrowRight' ? 1 : -1)
}

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  if ($gsap && rail.value) {
    context = $gsap.context(() => {
      if (progress.value) progressTo = $gsap.quickTo(progress.value, 'xPercent', { duration:.19, ease:'power2.out' })
    }, rail.value)
  }
  observer = new ResizeObserver(sync)
  if (rail.value) observer.observe(rail.value)
  sync()
})
onUnmounted(() => { stop(); observer?.disconnect(); context?.revert() })
</script>

<template>
  <section class="product-rail" :aria-labelledby="id + '-title'">
    <div class="product-rail-heading">
      <h2 :id="id + '-title'">{{ title }}</h2>
      <div v-if="overflow" class="product-rail-controls">
        <StreetIconButton variant="secondary" icon="ph:arrow-left-bold" :label="t('productInformation.previousProducts')" :aria-controls="id" :disabled="atStart" @click="step(-1)" />
        <StreetIconButton variant="secondary" icon="ph:arrow-right-bold" :label="t('productInformation.nextProducts')" :aria-controls="id" :disabled="atEnd" @click="step(1)" />
      </div>
    </div>
    <div :id="id" ref="rail" class="product-rail-track" :tabindex="overflow ? 0 : undefined" :role="overflow ? 'group' : undefined" :aria-label="overflow ? title : undefined" :data-dragging="dragging || undefined" @scroll.passive="sync" @wheel.passive="stop" @keydown="keys" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up" @pointerleave="!dragging && (pointer = undefined)" @click.capture="suppressNavigation">
      <CatalogCard v-for="piece in pieces" :key="piece.id" :piece="piece" variant="catalog" />
    </div>
    <div class="product-rail-progress" :data-visible="overflow || undefined" aria-hidden="true"><span ref="progress" /></div>
  </section>
</template>

<style scoped>
.product-rail { min-width:0; }
.product-rail-heading { display:flex; justify-content:space-between; align-items:center; gap:1rem; margin-bottom:.72rem; }
.product-rail h2 { font:600 clamp(1.5rem,3vw,2.4rem)/1.13 var(--street-font-display); }
.product-rail-track { --rail-gap:clamp(.58rem,1.45vw,1.15rem); position:relative; display:grid; grid-auto-flow:column; grid-auto-columns:calc((100% - 3 * var(--rail-gap)) / 4); gap:var(--rail-gap); overflow-x:auto; scrollbar-width:none; scroll-snap-type:x mandatory; padding:3px 0; }
.product-rail-track:focus-visible { outline-offset:1px; }
.product-rail-track > * { scroll-snap-align:start; }
.product-rail-track[data-dragging] { cursor:grabbing; user-select:none; }
.product-rail-controls { display:flex; gap:.3rem; }
.product-rail-controls :deep(button) { border:0; min-width:44px; transition:background-color .15s ease,scale .15s ease; }
.product-rail-controls :deep(button:active) { scale:.94; }
.product-rail-progress { display:none; }
@media (761px <= width < 1100px) { .product-rail-track { grid-auto-columns:calc((100% - 2 * var(--rail-gap)) / 3); } }
@media(max-width:760px) {
  .product-rail-track { grid-auto-columns:calc((100% - (2 * var(--rail-gap))) / 2.28); }
  .product-rail-track :deep(.catalog-card-caption) { column-gap:.25rem; }
  .product-rail-track :deep(.street-price) { white-space:nowrap; font-size:clamp(.76rem,2.15vw,.9rem); }
  .product-rail-controls { display:none; }
  .product-rail-progress[data-visible] { display:block; width:3.8rem; height:3px; border-radius:5px; background:var(--street-border); margin:.65rem auto 0; }
  .product-rail-progress span { display:block; width:50%; height:100%; border-radius:inherit; background:var(--street-accent); }
}
@media(max-width:365px) {
  .product-rail-track { grid-auto-columns:calc((100% - 2 * var(--rail-gap)) / 2.1); }
  .product-rail-track :deep(.catalog-card-caption) { padding-inline:.24rem; }
}
@media(prefers-reduced-motion:reduce) { .product-rail-controls :deep(button) { transition:none; scale:1; } }
</style>
