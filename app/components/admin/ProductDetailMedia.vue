<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{
  images: { id: string; url: string; name: string; cover: boolean }[]
  name: string
  editTo?: string
}>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const image = useTemplateRef<HTMLImageElement>('image')
const anchor = shallowRef<HTMLElement | null>(null)
const failed = reactive(new Set<string>())
const selectedId = ref('')
const open = ref(false)
const desktop = ref(false)
const dialogId = useId()
const position = computed(() => {
  const selected = props.images.findIndex(item => item.id === selectedId.value)
  return selected >= 0 ? selected : Math.max(0, props.images.findIndex(item => item.cover))
})
const selected = computed(() => props.images[position.value])
const hasImage = computed(() => selected.value && !failed.has(selected.value.url))
let context: gsap.Context | undefined

function select(step: number) {
  const item = props.images[position.value + step]
  if (item) selectedId.value = item.id
}

function enlarge(event: MouseEvent) {
  if (!hasImage.value) return
  desktop.value = matchMedia('(min-width: 901px)').matches
  anchor.value = event.currentTarget as HTMLElement
  open.value = true
}

function onKeys(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  select(event.key === 'ArrowLeft' ? -1 : 1)
}

onMounted(() => { if ($gsap && root.value) context = $gsap.context(() => {}, root.value) })
watch(selected, () => {
  if (!image.value || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  context.add(() => $gsap.fromTo(image.value, { opacity: .65 }, { opacity: 1, duration: .2, overwrite: true, clearProps: 'opacity' }))
}, { flush: 'post' })
onUnmounted(() => context?.revert())
</script>

<template>
  <section ref="root" class="detail-panel detail-media" aria-labelledby="detail-media-title">
    <header class="detail-panel-head">
      <h2 id="detail-media-title">{{ t('nativeProductDetails.media') }}</h2>
      <span v-if="images.length" class="detail-count">{{ t('nativeProductDetails.photoCount', images.length) }}</span>
    </header>

    <div v-if="selected" class="detail-stage" @keydown="onKeys">
      <img v-if="hasImage" :key="selected.id" ref="image" :src="selected.url" :alt="selected.name || name" @error="failed.add(selected.url)">
      <p v-else class="detail-image-feedback"><Icon name="solar:gallery-linear" aria-hidden="true" />{{ t('nativeProductDetails.imageFailed') }}</p>
      <span v-if="selected.cover && hasImage" class="detail-cover"><Icon name="solar:star-linear" aria-hidden="true" />{{ t('nativeProductDetails.cover') }}</span>
      <button class="detail-icon detail-zoom" type="button" aria-haspopup="dialog" :disabled="!hasImage" :aria-label="t('media.fullscreen')" @click="enlarge">
        <Icon name="solar:maximize-square-linear" aria-hidden="true" />
      </button>
    </div>
    <div v-else class="detail-stage detail-stage-empty">
      <div class="detail-image-feedback">
        <Icon name="solar:gallery-linear" aria-hidden="true" />
        <p>{{ t('nativeProductDetails.noPhotos') }}</p>
        <NuxtLink v-if="editTo" class="detail-button" :to="editTo">{{ t('nativeProductDetails.editPhotos') }}</NuxtLink>
      </div>
    </div>

    <div v-if="images.length > 1" class="detail-filmstrip">
      <div class="detail-thumbs" @keydown="onKeys">
        <button v-for="(item, index) in images" :key="item.id" type="button" :aria-pressed="index === position"
          :aria-label="t(item.cover ? 'nativeProductDetails.selectCover' : 'nativeProductDetails.selectPhoto', { number: index + 1 })"
          @click="selectedId = item.id">
          <img v-if="!failed.has(item.url)" :src="item.url" alt="" loading="lazy" @error="failed.add(item.url)">
          <Icon v-else name="solar:gallery-linear" aria-hidden="true" />
        </button>
      </div>
      <div class="detail-gallery-controls">
        <button class="detail-icon" type="button" :disabled="position === 0" :aria-label="t('nativeProductDetails.previousPhoto')" @click="select(-1)"><Icon name="solar:alt-arrow-left-linear" aria-hidden="true" /></button>
        <span class="detail-count" role="status">{{ position + 1 }} / {{ images.length }}</span>
        <button class="detail-icon" type="button" :disabled="position >= images.length - 1" :aria-label="t('nativeProductDetails.nextPhoto')" @click="select(1)"><Icon name="solar:alt-arrow-right-linear" aria-hidden="true" /></button>
      </div>
    </div>

    <AdminWorkspaceLayer v-model="open" v-model:anchor="anchor" appearance="shell" variant="filters" :desktop="false" :above="false" :center="desktop"
      class="workspace-shell-layer detail-layer detail-media-layer" :label="dialogId" :title="t('nativeProductDetails.media')">
      <div v-if="selected" class="detail-viewer" @keydown="onKeys">
        <img v-if="hasImage" :key="selected.id" :src="selected.url" :alt="selected.name || name" @error="failed.add(selected.url)">
        <p v-else class="detail-image-feedback">{{ t('nativeProductDetails.imageFailed') }}</p>
        <div v-if="images.length > 1" class="detail-gallery-controls">
          <button class="detail-icon" type="button" :disabled="position === 0" :aria-label="t('nativeProductDetails.previousPhoto')" @click="select(-1)"><Icon name="solar:alt-arrow-left-linear" aria-hidden="true" /></button>
          <span class="detail-count" role="status">{{ position + 1 }} / {{ images.length }}</span>
          <button class="detail-icon" type="button" :disabled="position >= images.length - 1" :aria-label="t('nativeProductDetails.nextPhoto')" @click="select(1)"><Icon name="solar:alt-arrow-right-linear" aria-hidden="true" /></button>
        </div>
      </div>
    </AdminWorkspaceLayer>
  </section>
</template>
