<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{ images: string[]; name: string; alt: string }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const rail = useTemplateRef<HTMLElement>('rail')
const visual = useTemplateRef<HTMLElement>('visual')
const selected = ref(0)
const viewer = ref(false)
const failed = ref<string[]>([])
const photos = computed(() => [...new Set(props.images.filter(Boolean))])
const current = computed(() => photos.value[selected.value])
let context: gsap.Context | undefined

onMounted(() => {
  if ($gsap && root.value) context = $gsap.context(() => {}, root.value)
})
onUnmounted(() => context?.revert())

function change(index: number) {
  if (!photos.value.length) return
  selected.value = (index + photos.value.length) % photos.value.length
  rail.value?.scrollTo({ left: selected.value * rail.value.clientWidth })
}
function onScroll() {
  if (rail.value?.clientWidth) selected.value = Math.round(rail.value.scrollLeft / rail.value.clientWidth)
}
function keys(event: KeyboardEvent) {
  if (photos.value.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  event.preventDefault()
  change(selected.value + (event.key === 'ArrowRight' ? 1 : -1))
}
function alt(index: number) {
  return index === 0 ? props.alt : t('shop.detailPhoto', { name: props.name })
}
function fail(image: string) {
  if (!failed.value.includes(image)) failed.value.push(image)
}
watch(selected, async () => {
  await nextTick()
  if (viewer.value && visual.value && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    context?.add(() => $gsap.fromTo(visual.value, { opacity: .76 }, { opacity: 1, duration: .2, overwrite: 'auto' }))
  }
})
let touchX: number | undefined
function finishTouch(event: TouchEvent) {
  const end = event.changedTouches[0]?.clientX
  if (touchX !== undefined && end !== undefined && Math.abs(end - touchX) > 40) change(selected.value + (end < touchX ? 1 : -1))
  touchX = undefined
}
</script>

<template>
  <section ref="root" class="product-media" :aria-label="t('shop.gallery')" @keydown="keys">
    <div class="product-media-frame">
      <div v-if="photos.length" ref="rail" class="product-media-rail" @scroll.passive="onScroll">
        <div v-for="(photo, index) in photos" :key="photo" class="product-media-slide">
          <img v-if="!failed.includes(photo)" :src="photo" :alt="alt(index)" width="640" height="640" :loading="index ? 'lazy' : 'eager'" :fetchpriority="index ? 'auto' : 'high'" decoding="async" @error="fail(photo)">
          <span v-else class="product-photo-missing"><Icon name="ph:image" aria-hidden="true" />{{ t('commerce.imageMissing') }}</span>
        </div>
      </div>
      <div v-else class="product-photo-missing"><Icon name="ph:image" aria-hidden="true" />{{ t('commerce.imageMissing') }}</div>
      <StreetIconButton v-if="current && !failed.includes(current)" class="product-media-zoom" variant="secondary" icon="ph:magnifying-glass-plus" :label="t('commerce.zoom')" aria-haspopup="dialog" @click="viewer = true" />
      <div v-if="photos.length > 1" class="product-media-arrows">
        <StreetIconButton variant="secondary" icon="ph:arrow-left" :label="t('commerce.previousPhoto')" @click="change(selected - 1)" />
        <span aria-live="polite">{{ selected + 1 }} / {{ photos.length }}</span>
        <StreetIconButton variant="secondary" icon="ph:arrow-right" :label="t('commerce.nextPhoto')" @click="change(selected + 1)" />
      </div>
    </div>

    <div v-if="photos.length > 1" class="product-media-thumbs">
      <button v-for="(photo, index) in photos" :key="photo" type="button" :aria-label="t('shop.photo', { number: index + 1 })" :aria-pressed="selected === index" @click="change(index)">
        <img v-if="!failed.includes(photo)" :src="photo" alt="" width="64" height="64" loading="lazy" @error="fail(photo)">
        <Icon v-else name="ph:image" aria-hidden="true" />
      </button>
    </div>

    <StreetDialog v-if="photos.length" v-model="viewer" :title="name" class="product-viewer">
      <div ref="visual" class="product-viewer-photo" @touchstart.passive="touchX = $event.touches[0]?.clientX" @touchend.passive="finishTouch">
        <img v-if="current && !failed.includes(current)" :src="current" :alt="alt(selected)" width="900" height="900" @error="fail(current)">
        <span v-else class="product-photo-missing"><Icon name="ph:image" aria-hidden="true" />{{ t('commerce.imageMissing') }}</span>
      </div>
      <template v-if="photos.length > 1" #actions>
        <StreetIconButton variant="secondary" icon="ph:arrow-left" :label="t('commerce.previousPhoto')" @click="change(selected - 1)" />
        <span aria-live="polite">{{ selected + 1 }} / {{ photos.length }}</span>
        <StreetIconButton variant="secondary" icon="ph:arrow-right" :label="t('commerce.nextPhoto')" @click="change(selected + 1)" />
      </template>
    </StreetDialog>
  </section>
</template>

<style scoped>
.product-media { min-width:0; }
.product-media-frame { position:relative; border-radius:14px; overflow:hidden; background:#f3f2f0; }
.product-media-rail { display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none; }
.product-media-slide { flex:0 0 100%; min-width:0; aspect-ratio:1; display:grid; place-items:center; scroll-snap-align:start; }
.product-media-slide img,.product-viewer-photo img { display:block; width:100%; height:100%; object-fit:contain; }
.product-photo-missing { aspect-ratio:1.4; display:grid; place-content:center; justify-items:center; gap:.6rem; color:var(--street-text-muted); }
.product-photo-missing .iconify { font-size:2.1rem; }
.product-media-frame .product-media-zoom { position:absolute; top:.65rem; right:.65rem; background:white; }
.product-media-arrows { position:absolute; inset:auto .65rem .65rem; display:flex; align-items:center; justify-content:space-between; pointer-events:none; }
.product-media-arrows :is(button,span) { background:white; pointer-events:auto; }
.product-media-arrows span { padding:.4rem .7rem; border-radius:7px; font-size:.82rem; font-weight:680; }
.product-media-thumbs { display:flex; gap:.55rem; overflow:auto; padding:.35rem; margin:.55rem -.35rem 0; }
.product-media-thumbs button { display:grid; place-items:center; flex:none; width:64px; height:64px; border:1px solid #e0dbd8; border-radius:8px; background:#f4f3f1; overflow:hidden; }
.product-media-thumbs button[aria-pressed=true] { border-color:var(--street-accent-ink); box-shadow:inset 0 0 0 1px var(--street-accent-ink); }
.product-media-thumbs img { width:100%; height:100%; object-fit:contain; }
.product-viewer :deep(.overlay-panel) { background:white; width:min(100%,50rem); }
.product-viewer-photo { display:grid; place-items:center; min-height:5rem; max-height:62dvh; background:#f3f2f0; border-radius:8px; overflow:hidden; touch-action:pan-y; }
.product-viewer-photo img { max-height:62dvh; }
:global(html:has(.product-viewer[open])) { overflow:hidden; }
</style>
