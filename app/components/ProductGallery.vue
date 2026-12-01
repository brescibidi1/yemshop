<script setup lang="ts">
import type { gsap } from 'gsap'
import type { ProductImagePresentation } from '~/data/lookbook'

const props = defineProps<{ images: string[]; presentation?: Record<string, ProductImagePresentation>; name: string; alt: string }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const rail = useTemplateRef<HTMLElement>('rail')
const thumbs = useTemplateRef<HTMLElement>('thumbs')
const selected = ref(0)
const pending = ref<number>()
const viewer = ref(false)
const zoomed = ref(false)
const dragging = ref(false)
const overflow = ref(false)
const failed = ref(new Set<string>())
const photos = computed(() => [...new Set(props.images.filter(src => src?.trim()))].filter(src => !failed.value.has(src)))
const ratios = reactive<Record<string, number>>({})
const frameRatio = ref(0)

function rememberRatio(image: HTMLImageElement) {
  const src = image.getAttribute('src')
  if (src && image.naturalWidth && image.naturalHeight) ratios[src] = image.naturalWidth / image.naturalHeight
}
function fillFrame(src: string) {
  const ratio = ratios[src]
  return props.presentation?.[src] === 'photo' && !!ratio && frameRatio.value > 0 &&
    Math.max(ratio / frameRatio.value, frameRatio.value / ratio) <= 1.16
}

const dots = computed(() => {
  const start = Math.max(0, Math.min(selected.value - 2, photos.value.length - 5))
  return photos.value.slice(start, start + 5).map((src, index) => ({ src, index:start + index }))
})

let context: gsap.Context | undefined
let transition: gsap.core.Tween | undefined
let observer: ResizeObserver | undefined
let reduced: MediaQueryList | undefined
let desktop: MediaQueryList | undefined
let pointer: { id: number; x: number; y: number; left: number } | undefined
let suppressClick = false
let zoomPhoto: HTMLImageElement | undefined
let zoomScale = 1
let xTo: gsap.QuickToFunc | undefined
let yTo: gsap.QuickToFunc | undefined

function photoAt(index: number) { return rail.value?.querySelectorAll<HTMLImageElement>('.product-media-slide img')[index] }
function stop(restore = true) {
  transition?.kill()
  transition = undefined
  pending.value = undefined
  if (restore) rail.value?.style.removeProperty('scroll-snap-type')
}
function scroll() {
  if (rail.value?.clientWidth && photos.value.length) selected.value = Math.max(0, Math.min(photos.value.length - 1, Math.round(rail.value.scrollLeft / rail.value.clientWidth)))
}
function change(index: number, focusSlide = false) {
  const el = rail.value
  if (!el || photos.value.length < 2) return
  resetZoom()
  const next = Math.max(0, Math.min(photos.value.length - 1, index))
  const left = next * el.clientWidth
  stop(false)
  el.style.scrollSnapType = 'none'
  const finish = () => {
    stop()
    scroll()
    if (focusSlide) el.querySelectorAll<HTMLElement>('.product-media-slide')[next]?.focus({ preventScroll:true })
  }
  if (!context || reduced?.matches || Math.abs(el.scrollLeft - left) < 1) {
    el.scrollLeft = left
    finish()
    return
  }
  pending.value = next
  context.add(() => {
    transition = $gsap.to(el, { scrollLeft: left, duration: .28, ease:'power2.out', onComplete: finish })
  })
}
function step(direction: number) { change((pending.value ?? selected.value) + direction) }

function down(event: PointerEvent) {
  suppressClick = false
  if (event.pointerType !== 'mouse' || event.button !== 0 || zoomed.value || photos.value.length < 2 || !rail.value) return
  stop()
  pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, left:rail.value.scrollLeft }
}
function move(event: PointerEvent) {
  if (zoomed.value) { follow(event.clientX, event.clientY); return }
  const el = rail.value
  if (!el || pointer?.id !== event.pointerId) return
  const dx = event.clientX - pointer.x
  if (!dragging.value && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - pointer.y))) return
  if (!dragging.value) {
    dragging.value = true
    suppressClick = true
    el.style.scrollSnapType = 'none'
    el.setPointerCapture(event.pointerId)
  }
  el.scrollLeft = pointer.left - dx
}
function up(event: PointerEvent, canceled = false) {
  const el = rail.value
  if (pointer?.id !== event.pointerId || !el) return
  if (dragging.value) {
    const distance = event.clientX - pointer.x
    const previous = Math.round(pointer.left / el.clientWidth)
    dragging.value = false
    change(canceled ? selected.value : Math.abs(distance) >= Math.min(58, el.clientWidth * .2) ? previous - Math.sign(distance) : previous)
  }
  pointer = undefined
}
function inspect(event: MouseEvent) {
  if (suppressClick && event.detail) { suppressClick = false; return }
  if (!desktop?.matches || event.detail === 0 || (event instanceof PointerEvent && event.pointerType === 'touch')) { openViewer(); return }
  if (zoomed.value) { resetZoom(); return }
  const image = photoAt(selected.value)
  if (!image?.naturalWidth || !rail.value?.clientWidth) return
  stop()
  if (zoomPhoto) {
    xTo?.tween.kill(); yTo?.tween.kill()
    $gsap?.killTweensOf(zoomPhoto)
    zoomPhoto.style.removeProperty('transform')
  }
  zoomPhoto = image
  const ratio = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight)
  zoomScale = Math.min(2.15, Math.max(1.16, 1.4 / ratio))
  zoomed.value = true
  if (context && !reduced?.matches) {
    context.add(() => {
      xTo = $gsap.quickTo(image, 'x', { duration:.28, ease:'power3.out' })
      yTo = $gsap.quickTo(image, 'y', { duration:.28, ease:'power3.out' })
      $gsap.to(image, { scale:zoomScale, duration:.25, ease:'power2.out' })
    })
  }
  follow(event.clientX, event.clientY)
}
function follow(clientX: number, clientY: number) {
  const el = rail.value
  if (!el || !zoomPhoto) return
  const bounds = el.getBoundingClientRect()
  const x = Math.max(-.5, Math.min(.5, .5 - (clientX - bounds.left) / bounds.width)) * bounds.width * (zoomScale - 1)
  const y = Math.max(-.5, Math.min(.5, .5 - (clientY - bounds.top) / bounds.height)) * bounds.height * (zoomScale - 1)
  if (xTo && yTo) { xTo(x); yTo(y) }
  else zoomPhoto.style.transform = `translate3d(${x}px,${y}px,0) scale(${zoomScale})`
}
function resetZoom(immediate = false) {
  if (!zoomed.value || !zoomPhoto) return
  zoomed.value = false
  const image = zoomPhoto
  xTo?.tween.kill()
  yTo?.tween.kill()
  xTo = yTo = undefined
  $gsap?.killTweensOf(image)
  if (context && !reduced?.matches && !immediate) {
    context.add(() => $gsap.to(image, { x:0, y:0, scale:1, duration:.22, clearProps:'transform' }))
  } else image.style.removeProperty('transform')
}
function openViewer() {
  resetZoom(true)
  viewer.value = true
}
function keys(event: KeyboardEvent) {
  if (viewer.value || (event.target as HTMLElement).closest('.product-viewer')) return
  if (event.key === 'Escape' && zoomed.value) { event.preventDefault(); resetZoom(); return }
  if (photos.value.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  event.preventDefault()
  const direction = event.key === 'ArrowRight' ? 1 : -1
  change((pending.value ?? selected.value) + direction, (event.target as HTMLElement).matches('.product-media-slide'))
}
function fail(src: string) {
  if (!src || failed.value.has(src)) return
  const previous = photos.value[selected.value]
  failed.value.add(src)
  stop()
  const index = photos.value.indexOf(previous ?? '')
  selected.value = index >= 0 ? index : Math.max(0, Math.min(selected.value, photos.value.length - 1))
  nextTick(align)
}
function revealThumb() {
  const list = thumbs.value
  const thumb = list?.children[selected.value] as HTMLElement | undefined
  if (!list || !thumb) return
  const item = thumb.getBoundingClientRect()
  const frame = list.getBoundingClientRect()
  const horizontal = window.matchMedia('(max-width:760px)').matches
  const start = horizontal ? item.left - frame.left : item.top - frame.top
  const end = horizontal ? item.right - frame.right : item.bottom - frame.bottom
  const delta = start < 0 ? start - 3 : end > 0 ? end + 3 : 0
  if (!delta) return
  const axis = horizontal ? 'scrollLeft' : 'scrollTop'
  const position = list[axis] + delta
  if (!context || reduced?.matches) list[axis] = position
  else context.add(() => $gsap.to(list, { [axis]:position, duration:.2, ease:'power2.out', overwrite:'auto' }))
}
function align() {
  if (rail.value?.clientHeight) {
    frameRatio.value = rail.value.clientWidth / rail.value.clientHeight
    rail.value.scrollLeft = selected.value * rail.value.clientWidth
  }
  const list = thumbs.value
  overflow.value = Boolean(list?.parentElement?.clientHeight && list.scrollHeight > list.parentElement.clientHeight + 1)
  revealThumb()
}
watch(selected, () => { resetZoom(true); revealThumb() })
watch(thumbs, (list, old) => {
  if (old) observer?.unobserve(old)
  if (list) observer?.observe(list)
})
onMounted(() => {
  if ($gsap && root.value) context = $gsap.context(() => {}, root.value)
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  desktop = window.matchMedia('(hover:hover) and (pointer:fine)')
  for (const image of rail.value?.querySelectorAll('img') ?? []) {
    if (image.complete && !image.naturalWidth) fail(image.getAttribute('src') ?? '')
    else rememberRatio(image)
  }
  observer = new ResizeObserver(() => {
    const index = pending.value
    stop()
    if (index !== undefined) selected.value = index
    resetZoom(true)
    align()
  })
  if (rail.value) observer.observe(rail.value)
  if (thumbs.value) observer.observe(thumbs.value)
})
onUnmounted(() => { observer?.disconnect(); stop(); resetZoom(true); context?.revert() })
</script>

<template>
  <section ref="root" class="product-media" :data-multiple="photos.length > 1 || undefined" :aria-label="t('shop.gallery')" @keydown="keys">
    <div class="product-media-frame" :data-zoomed="zoomed || undefined" :data-dragging="dragging || undefined">
      <div ref="rail" class="product-media-rail" @scroll.passive="scroll" @wheel.passive="resetZoom(true)" @pointerdown="down" @pointermove="move" @pointerup="up($event)" @pointercancel="up($event, true)" @lostpointercapture="up($event, true)" @pointerleave="!dragging && (pointer = undefined)">
        <button v-for="(src,index) in photos" :key="src" type="button" class="product-media-slide" :data-presentation="presentation?.[src]" :data-fill="fillFrame(src) || undefined" :tabindex="index === selected ? undefined : -1" :aria-label="t(zoomed ? 'commerce.zoomOut' : 'commerce.zoom')" @click="inspect">
          <img :src="src" :alt="index ? t('shop.detailPhoto', { name }) : alt" width="640" height="640" :loading="index ? 'lazy' : 'eager'" :fetchpriority="index ? 'auto' : 'high'" decoding="async" draggable="false" @load="rememberRatio($event.target as HTMLImageElement)" @error="fail(src)">
        </button>
      </div>
      <div v-if="!photos.length" class="product-photo-missing"><Icon name="ph:image" aria-hidden="true" />{{ t('commerce.imageMissing') }}</div>
      <button v-if="photos.length" type="button" class="product-gallery-button product-media-fullscreen" :aria-label="t('commerce.fullscreenPhoto')" aria-haspopup="dialog" @click="openViewer"><Icon name="ph:arrows-out-bold" aria-hidden="true" /></button>
      <template v-if="photos.length > 1">
        <button type="button" class="product-gallery-button product-media-prev" :aria-label="t('commerce.previousPhoto')" :disabled="selected === 0" @click="step(-1)"><Icon name="ph:caret-left-bold" aria-hidden="true" /></button>
        <button type="button" class="product-gallery-button product-media-next" :aria-label="t('commerce.nextPhoto')" :disabled="selected === photos.length - 1" @click="step(1)"><Icon name="ph:caret-right-bold" aria-hidden="true" /></button>
        <div class="product-media-dots">
          <button v-for="dot in dots" :key="dot.src" type="button" :aria-label="t('commerce.showImage', { index:dot.index + 1,total:photos.length })" :aria-current="dot.index === selected ? 'true' : undefined" @click="change(dot.index)"><span /></button>
        </div>
      </template>
    </div>
    <div v-if="photos.length > 1" class="product-thumbs">
      <div ref="thumbs" class="product-thumbs-scroll">
        <button v-for="(src, index) in photos" :key="src" type="button" :aria-label="t('shop.photo', { number:index + 1 })" :aria-pressed="selected === index" @click="change(index)">
          <img :src="src" alt="" width="64" height="64" loading="lazy" @error="fail(src)">
        </button>
      </div>
      <div v-if="overflow" class="product-thumbs-controls">
        <button type="button" :aria-label="t('commerce.previousPhoto')" :disabled="selected === 0" @click="step(-1)"><Icon name="ph:caret-up-bold" aria-hidden="true" /></button>
        <button type="button" :aria-label="t('commerce.nextPhoto')" :disabled="selected === photos.length - 1" @click="step(1)"><Icon name="ph:caret-down-bold" aria-hidden="true" /></button>
      </div>
    </div>
    <ProductImageViewer v-model="viewer" :photos="photos" :selected="selected" :name="name" :alt="alt" @select="change" @failed="fail" />
  </section>
</template>

<style scoped>
.product-media { position:relative; min-width:0; display:grid; align-self:start; grid-template-columns:minmax(0,1fr); gap:1rem; }
.product-media[data-multiple] { grid-template-columns:4.1rem minmax(0,1fr); }
.product-media[data-multiple] .product-media-frame { grid-area:1 / 2; }
.product-thumbs { grid-area:1 / 1; }
.product-media-frame { position:relative; aspect-ratio:1.08; overflow:hidden; min-width:0; border-radius:.9rem; background:var(--street-surface-subtle); isolation:isolate; }
.product-media-rail { position:absolute; inset:0; display:flex; overflow:hidden; }
[data-multiple] .product-media-rail { overflow-x:auto; scrollbar-width:none; scroll-snap-type:x mandatory; overscroll-behavior-x:contain; }
.product-media-slide { position:relative; flex:0 0 100%; min-width:0; scroll-snap-align:start; scroll-snap-stop:always; cursor:zoom-in; user-select:none; overflow:hidden; }
.product-media-slide:focus-visible { outline-offset:-3px; }
.product-media-slide img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; pointer-events:none; }
.product-media-slide[data-fill] img { object-fit:cover; }
.product-media-slide[data-presentation=detail] { background:var(--street-charcoal,#2a2a2e); }
.product-media-slide[data-presentation=cutout] img { padding:clamp(1rem,4vw,3.5rem); }
[data-zoomed] .product-media-slide { cursor:zoom-out; }
[data-dragging] .product-media-slide { cursor:grabbing; }
.product-photo-missing { position:absolute; inset:0; display:grid; place-content:center; justify-items:center; gap:.5rem; color:var(--street-text-muted); }
.product-photo-missing .iconify { font-size:1.85rem; }
.product-thumbs { position:relative; min-height:0; }
.product-thumbs-scroll { position:absolute; inset:0 0 0; display:flex; flex-direction:column; gap:.55rem; overflow-y:auto; scrollbar-width:none; padding:2px; }
.product-thumbs:has(.product-thumbs-controls) .product-thumbs-scroll { bottom:46px; }
.product-thumbs-scroll button { flex:none; height:3.8rem; border-radius:.5rem; overflow:hidden; background:var(--street-surface-subtle); }
.product-thumbs-scroll button[aria-pressed=true] { outline:2px solid var(--street-accent); outline-offset:-2px; }
.product-thumbs-scroll img { width:100%; height:100%; object-fit:contain; }
.product-thumbs-controls { position:absolute; inset:auto 0 0; display:flex; justify-content:center; }
.product-thumbs-controls button { flex:1; min-height:44px; }
.product-thumbs-controls button:disabled { opacity:.4; }
.product-gallery-button { position:absolute; display:grid; place-items:center; width:44px; height:44px; border-radius:50%; background:#0c0c0deb; color:var(--street-cream); }
.product-gallery-button:enabled:hover { background:var(--street-black); color:#ff9b65; }
.product-gallery-button:disabled { opacity:.45; }
.product-media-fullscreen { top:.65rem; right:.65rem; }
.product-media-prev,.product-media-next { top:50%; translate:0 -50%; }
.product-media-prev { left:.65rem; }
.product-media-next { right:.65rem; }
.product-media-dots { position:absolute; bottom:.3rem; left:50%; translate:-50%; display:flex; isolation:isolate; }
.product-media-dots::before { position:absolute; inset:14px 0; content:''; border-radius:1rem; background:#0c0c0de8; z-index:-1; }
.product-media-dots button { width:30px; height:44px; display:grid; place-items:center; }
.product-media-dots span { width:5px; height:5px; border-radius:8px; background:var(--street-cream); transition:width .2s,background .2s; }
.product-media-dots [aria-current] span { width:15px; background:var(--street-accent); }
@media(max-width:760px) {
  .product-media[data-multiple] { grid-template-columns:minmax(0,1fr); gap:.5rem; }
   .product-media[data-multiple] .product-media-frame { grid-area:1 / 1; }
  .product-thumbs { grid-area:2 / 1; }
  .product-thumbs-scroll { position:static; flex-direction:row; overflow-x:auto; overflow-y:hidden; gap:.42rem; }
  .product-thumbs-scroll button { width:51px; height:51px; }
  .product-thumbs-controls { display:none; }
  .product-media-frame { aspect-ratio:1.14; }
  .product-media-prev,.product-media-next { display:none; }
}
@media(prefers-reduced-motion:reduce) { .product-media-dots span { transition:none; } }
</style>
