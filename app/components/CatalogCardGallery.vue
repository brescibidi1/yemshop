<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{ images: string[]; destination: string; name: string; alt: string }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const viewport = useTemplateRef<HTMLElement>('viewport')
const failed = ref(new Set<string>())
const images = computed(() => [...new Set(props.images.filter(src => src?.trim()))].filter(src => !failed.value.has(src)))
const active = ref(0)
const pending = ref<number>()
const dragging = ref(false)
const indicators = computed(() => {
  const start = Math.max(0, Math.min(active.value - 2, images.value.length - 5))
  return images.value.slice(start, start + 5).map((src, index) => ({ src, index: start + index }))
})
let context: gsap.Context | undefined
let motion: MediaQueryList | undefined
let tween: gsap.core.Tween | undefined
let pointer: { id: number; x: number; left: number } | undefined
let suppressClick = false
let observer: ResizeObserver | undefined

function sync() {
  const el = viewport.value
  if (el?.clientWidth) active.value = Math.min(images.value.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)))
}
function stop(restoreSnap = true) {
  tween?.kill()
  tween = undefined
  pending.value = undefined
  if (restoreSnap) viewport.value?.style.removeProperty('scroll-snap-type')
}
function go(index: number, focusSlide = false) {
  const el = viewport.value
  if (!el || images.value.length < 2) return
  const next = Math.max(0, Math.min(images.value.length - 1, index))
  const left = next * el.clientWidth
  stop(false)
  el.style.scrollSnapType = 'none'
  const finish = () => {
    stop()
    sync()
    if (focusSlide) el.querySelectorAll<HTMLElement>('.gallery-slide')[next]?.focus({ preventScroll: true })
  }
  if (!context || motion?.matches || Math.abs(el.scrollLeft - left) < 1) {
    el.scrollLeft = left
    finish()
    return
  }
  pending.value = next
  context.add(() => {
    tween = $gsap.to(el, { scrollLeft: left, duration: .24, ease: 'power2.out', onComplete: finish })
  })
}
function step(direction: number) { go((pending.value ?? active.value) + direction) }

function down(event: PointerEvent) {
  suppressClick = false
  stop()
  if (event.pointerType === 'mouse' && event.button === 0 && images.value.length > 1 && viewport.value) {
    pointer = { id: event.pointerId, x: event.clientX, left: viewport.value.scrollLeft }
  }
}
function move(event: PointerEvent) {
  const el = viewport.value
  if (!el || pointer?.id !== event.pointerId) return
  const distance = event.clientX - pointer.x
  if (!dragging.value && Math.abs(distance) < 7) return
  if (!dragging.value) {
    dragging.value = true
    suppressClick = true
    el.style.scrollSnapType = 'none'
    el.setPointerCapture(event.pointerId)
  }
  el.scrollLeft = pointer.left - distance
}
function up(event: PointerEvent) {
  const el = viewport.value
  if (pointer?.id !== event.pointerId || !el) return
  const distance = event.clientX - pointer.x
  if (dragging.value) {
    const base = Math.round(pointer.left / el.clientWidth)
    const next = Math.abs(distance) > Math.min(48, el.clientWidth * .22)
      ? base - Math.sign(distance) : base
    dragging.value = false
    go(next)
  }
  pointer = undefined
}
function cancel(event: PointerEvent) {
  if (pointer?.id !== event.pointerId) return
  pointer = undefined
  if (dragging.value) { dragging.value = false; go(active.value) }
}
function click(event: MouseEvent) {
  if (suppressClick && event.detail !== 0) {
    event.preventDefault()
    event.stopPropagation()
    suppressClick = false
  }
}
function key(event: KeyboardEvent) {
  if (images.value.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  event.preventDefault()
  const direction = event.key === 'ArrowRight' ? 1 : -1
  go((pending.value ?? active.value) + direction, event.target instanceof HTMLAnchorElement)
}
function fail(src: string) {
  if (failed.value.has(src)) return
  const current = images.value[active.value]
  failed.value.add(src)
  const next = Math.max(0, images.value.indexOf(current ?? ''))
  stop()
  active.value = next
  nextTick(() => { if (viewport.value) viewport.value.scrollLeft = next * viewport.value.clientWidth })
}

onMounted(() => {
  const el = viewport.value
  if (!el) return
  if ($gsap) context = $gsap.context(() => {}, el)
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  // An SSR image can finish loading before hydration attaches its error listener.
  for (const image of el.querySelectorAll('img')) {
    const src = image.getAttribute('src')
    if (src && image.complete && !image.naturalWidth) fail(src)
  }
  observer = new ResizeObserver(() => {
    const index = pending.value ?? active.value
    stop()
    el.scrollLeft = index * el.clientWidth
  })
  observer.observe(el)
})
onUnmounted(() => { stop(); observer?.disconnect(); context?.revert() })
</script>

<template>
  <div class="card-gallery" :data-multiple="images.length > 1 || undefined" :data-dragging="dragging || undefined" @keydown="key">
    <div ref="viewport" class="gallery-viewport" @scroll.passive="sync" @wheel.passive="stop()" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="cancel" @lostpointercapture="cancel" @pointerleave="!dragging && (pointer = undefined)" @click.capture="click">
      <NuxtLink v-for="(src, index) in images" :key="src" :to="destination" class="gallery-slide" :tabindex="index === active ? undefined : -1" :aria-hidden="index !== active || undefined" :aria-label="t('commerce.viewItem', { name })" draggable="false">
        <img :src="src" :alt="index === 0 ? alt : ''" loading="lazy" decoding="async" width="512" height="512" draggable="false" @error="fail(src)">
      </NuxtLink>
      <NuxtLink v-if="!images.length" :to="destination" class="gallery-slide" :aria-label="t('commerce.viewItem', { name })"><Icon name="ph:image" :aria-label="t('commerce.imageMissing')" role="img" /></NuxtLink>
    </div>
    <template v-if="images.length > 1">
      <button class="gallery-arrow gallery-prev" type="button" :aria-label="t('commerce.previousImage', { name })" :aria-disabled="active === 0" @click="step(-1)"><Icon name="ph:caret-left-bold" aria-hidden="true" /></button>
      <button class="gallery-arrow gallery-next" type="button" :aria-label="t('commerce.nextImage', { name })" :aria-disabled="active === images.length - 1" @click="step(1)"><Icon name="ph:caret-right-bold" aria-hidden="true" /></button>
      <div class="gallery-dots">
        <button v-for="dot in indicators" :key="dot.src" type="button" :aria-label="t('commerce.showImage', { index: dot.index + 1, total: images.length })" :aria-current="dot.index === active ? 'true' : undefined" @click="go(dot.index)"><span /></button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.card-gallery { position:relative; aspect-ratio:1.04; overflow:hidden; border-radius:.75rem .75rem 0 0; background:var(--street-surface-subtle); }
.gallery-viewport { display:flex; position:absolute; inset:0; overflow:hidden; }
[data-multiple] .gallery-viewport { overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none; overscroll-behavior-x:contain; }
.gallery-slide { flex:0 0 100%; min-width:0; display:grid; place-items:center; scroll-snap-align:start; scroll-snap-stop:always; user-select:none; color:var(--street-text-muted); }
.gallery-slide:focus-visible { outline-offset:-3px; }
.gallery-slide img { display:block; width:100%; height:100%; object-fit:contain; }
.gallery-slide > .iconify { font-size:2rem; }
[data-dragging] .gallery-slide { cursor:grabbing; }
.gallery-arrow { position:absolute; top:50%; translate:0 -50%; width:44px; height:44px; display:grid; place-items:center; color:white; opacity:0; transition:opacity .15s ease; isolation:isolate; }
.gallery-arrow::before { content:''; position:absolute; inset:5px; border-radius:50%; background:#0c0c0de8; z-index:-1; }
.gallery-arrow[aria-disabled=true] { color:#b8b0aa; }
.card-gallery:is(:hover,:focus-within) .gallery-arrow { opacity:1; }
.gallery-arrow:is(:hover,:focus-visible):not([aria-disabled=true])::before { background:var(--street-black); }
.gallery-prev { left:.2rem; } .gallery-next { right:.2rem; }
.gallery-dots { position:absolute; bottom:.1rem; left:50%; translate:-50% 0; display:flex; align-items:center; justify-content:center; isolation:isolate; }
.gallery-dots::before { position:absolute; content:''; inset:15px 0; border-radius:1rem; background:#0c0c0ddb; z-index:-1; }
.gallery-dots button { flex:none; width:27px; height:44px; display:grid; place-items:center; }
.gallery-dots span { width:5px; height:5px; border-radius:6px; background:var(--street-cream); transition:width .2s ease,background .2s ease; }
.gallery-dots [aria-current] span { width:14px; background:var(--street-accent); }
@media(hover:none) { .gallery-arrow:not(:focus-visible) { opacity:0; pointer-events:none; } }
@media(max-width:430px) {
  .gallery-dots button { width:24px; }
  .gallery-dots::before { inset-block:16px; }
  .gallery-dots [aria-current] span { width:11px; }
}
@media(prefers-reduced-motion:reduce) { .gallery-arrow,.gallery-dots span { transition:none; } }
</style>
