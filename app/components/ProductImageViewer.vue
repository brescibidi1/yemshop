<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{ photos: string[]; selected: number; name: string; alt: string }>()
const emit = defineEmits<{ select: [index: number]; failed: [photo: string] }>()
const open = defineModel<boolean>({ required: true })
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const stage = useTemplateRef<HTMLElement>('stage')
const photo = useTemplateRef<HTMLImageElement>('photo')
const thumbs = useTemplateRef<HTMLElement>('thumbs')
const scale = ref(1)
const maximum = ref(2)
const transform = { x: 0, y: 0 }
let context: gsap.Context | undefined
let motion: MediaQueryList | undefined
let observer: ResizeObserver | undefined
const pointers = new Map<number, { x: number; y: number }>()
let start: { x: number; y: number } | undefined

const position = computed(() => [props.selected + 1, props.photos.length].map(value => String(value).padStart(2, '0')).join(' / '))
function fit() {
  const frame = stage.value
  const image = photo.value
  if (!frame || !image?.naturalWidth || !frame.clientWidth || !frame.clientHeight) return { width: 0, height: 0, ratio: 1 }
  const ratio = Math.min(frame.clientWidth / image.naturalWidth, frame.clientHeight / image.naturalHeight)
  return { width: image.naturalWidth * ratio, height: image.naturalHeight * ratio, ratio }
}
function limit() {
  const { ratio } = fit()
  maximum.value = Math.min(3, Math.max(1.25, 1.4 / ratio))
  if (scale.value > 1) update(scale.value, transform.x, transform.y)
}
function update(value: number, x = 0, y = 0) {
  scale.value = Math.min(maximum.value, Math.max(1, value))
  const { width, height } = fit()
  function bound(length: number, viewport: number, offset: number) {
    const max = Math.max(0, (length * scale.value - viewport) / 2)
    return Math.max(-max, Math.min(max, offset))
  }
  transform.x = bound(width, stage.value?.clientWidth ?? 0, x)
  transform.y = bound(height, stage.value?.clientHeight ?? 0, y)
  if (photo.value) photo.value.style.transform = `translate3d(${transform.x}px,${transform.y}px,0) scale(${scale.value})`
}
function zoom(direction: number) {
  if (photo.value) $gsap?.killTweensOf(photo.value)
  update(scale.value + direction * .34, transform.x, transform.y)
}
function down(event: PointerEvent) {
  if (event.button !== 0) return
  if (photo.value) $gsap?.killTweensOf(photo.value)
  const position = { x: event.clientX, y: event.clientY }
  if (!pointers.size) start = position
  pointers.set(event.pointerId, position)
  if (pointers.size > 1) start = undefined
  stage.value?.setPointerCapture(event.pointerId)
}
function move(event: PointerEvent) {
  const previous = pointers.get(event.pointerId)
  if (!previous) return
  const current = { x: event.clientX, y: event.clientY }
  const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1]
  pointers.set(event.pointerId, current)
  if (other) {
    const before = Math.hypot(previous.x - other.x, previous.y - other.y)
    const after = Math.hypot(current.x - other.x, current.y - other.y)
    if (before <= 4 || !stage.value) return
    const bounds = stage.value.getBoundingClientRect()
    const centerX = bounds.left + bounds.width / 2
    const centerY = bounds.top + bounds.height / 2
    const factor = Math.min(maximum.value, Math.max(1, scale.value * after / before)) / scale.value
    update(scale.value * factor,
      (current.x + other.x) / 2 - centerX - ((previous.x + other.x) / 2 - centerX - transform.x) * factor,
      (current.y + other.y) / 2 - centerY - ((previous.y + other.y) / 2 - centerY - transform.y) * factor)
  } else if (scale.value > 1) {
    update(scale.value, transform.x + current.x - previous.x, transform.y + current.y - previous.y)
  }
}
function up(event: PointerEvent, canceled = false) {
  pointers.delete(event.pointerId)
  if (!canceled && start && scale.value === 1 && !pointers.size) {
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y)) select(x < 0 ? 1 : -1)
  }
  if (!pointers.size) start = undefined
}
function select(direction: number) { emit('select', props.selected + direction) }
function keys(event: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', '+', '-'].includes(event.key)) return
  event.preventDefault()
  if (event.key === '+' || event.key === '-') zoom(event.key === '+' ? 1 : -1)
  else select(event.key === 'ArrowRight' ? 1 : -1)
}
watch([() => props.selected, open], async ([index, visible], [old]) => {
  pointers.clear()
  start = undefined
  await nextTick()
  update(1)
  if (!visible) return
  limit()
  const thumb = thumbs.value?.children[index] as HTMLElement | undefined
  if (thumb && thumbs.value) {
    const rail = thumbs.value
    const left = thumb.offsetLeft - rail.clientWidth / 2 + thumb.clientWidth / 2
    rail.scrollLeft = Math.max(0, left)
  }
  if (visible && index !== old && photo.value && context && !motion?.matches) {
    context.add(() => $gsap.fromTo(photo.value, { x: index > old ? 22 : -22, opacity: .64 }, {
      x: 0, opacity: 1, duration: .22, overwrite: true, clearProps: 'opacity,transform',
    }))
  }
})
onMounted(() => {
  if ($gsap && stage.value) context = $gsap.context(() => {}, stage.value)
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (stage.value) {
    observer = new ResizeObserver(() => { if (open.value) limit() })
    observer.observe(stage.value)
  }
})
onUnmounted(() => { observer?.disconnect(); context?.revert() })
</script>

<template>
  <StreetDialog v-model="open" :title="name" class="product-viewer" data-retail-surface="dark" @keydown="keys">
    <div class="viewer-content">
      <div ref="stage" class="viewer-stage" :data-zoomed="scale > 1 || undefined" @pointerdown="down" @pointermove="move" @pointerup="up($event)" @pointercancel="up($event, true)" @lostpointercapture="up($event, true)">
        <img v-if="photos[selected]" :key="photos[selected]" ref="photo" :src="photos[selected]" :alt="selected ? t('shop.detailPhoto', { name }) : alt" @load="limit" @error="emit('failed', ($event.target as HTMLImageElement).getAttribute('src') ?? '')" draggable="false">
        <p v-else>{{ t('commerce.imageMissing') }}</p>
      </div>
      <div class="viewer-navigation">
        <StreetIconButton v-if="photos.length > 1" variant="ghost" icon="ph:caret-left-bold" :label="t('commerce.previousPhoto')" :disabled="selected === 0" @click="select(-1)" />
        <span v-if="photos.length" class="viewer-position" aria-live="polite">{{ position }}</span>
        <StreetIconButton v-if="photos.length > 1" variant="ghost" icon="ph:caret-right-bold" :label="t('commerce.nextPhoto')" :disabled="selected === photos.length - 1" @click="select(1)" />
        <div class="viewer-zoom-controls" v-if="photos.length">
          <StreetIconButton variant="ghost" icon="ph:magnifying-glass-minus" :label="t('commerce.zoomOut')" :disabled="scale <= 1" @click="zoom(-1)" />
          <StreetIconButton variant="ghost" icon="ph:magnifying-glass-plus" :label="t('commerce.zoomIn')" :disabled="scale >= maximum" @click="zoom(1)" />
        </div>
      </div>
      <div v-if="photos.length > 1" ref="thumbs" class="viewer-thumbs">
        <button v-for="(src, index) in photos" :key="src" type="button" :aria-label="t('shop.photo', { number: index + 1 })" :aria-pressed="index === selected" @click="emit('select', index)">
          <img :src="src" alt="" loading="lazy" width="64" height="64" @error="emit('failed', src)">
        </button>
      </div>
    </div>
  </StreetDialog>
</template>

<style scoped>
.product-viewer[data-retail-surface=dark] { padding:0; color:var(--street-text); }
.product-viewer::backdrop { background:var(--street-black); }
.product-viewer[open] { grid-template: minmax(0,1fr) / minmax(0,1fr); }
.product-viewer:deep(.overlay-panel) { width:100%; height:100%; min-height:0; border-radius:0; gap:0; padding:0; background:var(--street-black); }
.product-viewer:deep(.overlay-heading) { padding:env(safe-area-inset-top) max(1rem,env(safe-area-inset-right)) 0 max(1rem,env(safe-area-inset-left)); min-height:calc(3.5rem + env(safe-area-inset-top)); }
.product-viewer:deep(.overlay-heading h2) { font:700 clamp(.85rem,2.5vw,1.05rem)/1.3 var(--street-font-body); }
.product-viewer:deep(.overlay-heading button) { background:var(--street-surface-subtle); color:var(--street-text); border:0; flex:none; }
.product-viewer:deep(.overlay-content) { min-height:0; overflow:hidden; }
.viewer-content { display:grid; grid-template-rows:minmax(0,1fr) auto auto; height:100%; padding:0 max(.75rem,env(safe-area-inset-right)) max(.65rem,env(safe-area-inset-bottom)) max(.75rem,env(safe-area-inset-left)); }
.viewer-stage { display:grid; place-items:center; min-height:0; overflow:hidden; touch-action:none; user-select:none; }
.viewer-stage img { width:100%; height:100%; min-height:0; object-fit:contain; pointer-events:none; }
.viewer-stage[data-zoomed] { cursor:grab; }
.viewer-stage[data-zoomed]:active { cursor:grabbing; }
.viewer-navigation { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:.12rem; min-height:46px; }
.viewer-position { font:700 .78rem/1 var(--street-font-body); font-variant-numeric:tabular-nums; padding-inline:.25rem; }
.viewer-navigation :deep(button) { color:var(--street-text); min-width:44px; }
.viewer-navigation :deep(button:disabled) { opacity:.4; }
.viewer-zoom-controls { display:flex; margin-inline-start:.4rem; padding-inline-start:.35rem; border-inline-start:1px solid var(--street-border); }
.viewer-thumbs { position:relative; display:flex; gap:.45rem; max-width:100%; width:max-content; margin-inline:auto; overflow-x:auto; scrollbar-width:thin; padding:.24rem; }
.viewer-thumbs button { flex:none; width:54px; height:54px; border-radius:.4rem; overflow:hidden; background:var(--street-surface); }
.viewer-thumbs button[aria-pressed=true] { outline:2px solid var(--street-accent); outline-offset:-2px; }
.viewer-thumbs img { width:100%; height:100%; object-fit:contain; }
:global(html:has(.product-viewer[open])) { overflow:hidden; }
</style>
