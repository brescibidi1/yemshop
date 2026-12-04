<script setup lang="ts">
import type { LookProduct } from '~~/shared/looks'
import type { gsap } from 'gsap'

const props = defineProps<{ products: readonly LookProduct[]; studio?: boolean }>()
const { t } = useI18n()
const { $gsap, $flip } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('mosaic')
const pieces = computed(() => props.products.slice(0, 4))
const failed = ref<Record<string, string>>({})
let context: gsap.Context | undefined
let motion: MediaQueryList | undefined
let animation: gsap.core.Timeline | undefined

onMounted(() => {
  if (props.studio && root.value && $gsap) {
    motion = matchMedia('(prefers-reduced-motion: reduce)')
    context = $gsap.context(() => {}, root.value)
  }
})
watch(pieces, async () => {
  if (!context || motion?.matches || !$flip || !root.value) return
  animation?.progress(1)
  const before = $flip.getState(root.value.querySelectorAll('.look-tile'))
  await nextTick()
  if (!context || !root.value) return
  context.add(() => {
    animation = $flip.from(before, {
      targets: root.value!.querySelectorAll('.look-tile'), duration: .25, ease: 'power2.out', scale: true,
      onEnter: nodes => $gsap.from(nodes, { opacity: .4, duration: .18, clearProps: 'opacity' }),
    })
  })
})
onUnmounted(() => context?.revert())
</script>

<template>
  <div ref="mosaic" class="look-mosaic" :data-pieces="pieces.length" :data-studio="studio || undefined">
    <div v-for="(piece, index) in pieces" :key="piece.id" class="look-tile" :data-flip-id="piece.id">
      <img v-if="piece.image && failed[piece.id] !== piece.image" :src="piece.image" :alt="studio ? piece.name : ''" decoding="async" :loading="studio ? 'eager' : 'lazy'" @error="failed[piece.id] = piece.image!">
      <Icon v-else name="solar:gallery-linear" mode="svg" aria-hidden="true" />
      <span v-if="studio" class="look-tile-index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
      <span v-if="index === 3 && products.length > 4" class="look-tile-more" :aria-label="t('looks.morePieces', products.length - 4)">+{{ products.length - 4 }}</span>
    </div>
    <div v-if="!pieces.length" class="look-mosaic-empty">
      <Icon name="solar:gallery-wide-linear" mode="svg" aria-hidden="true" />
      <span>{{ t('looks.emptyComposition') }}</span>
    </div>
  </div>
</template>

<style src="~/assets/css/admin-looks.css"></style>
