<script setup lang="ts">
import type { gsap } from 'gsap'

const props = withDefaults(defineProps<{
  variant?: 'primary' | 'dark' | 'secondary' | 'outline' | 'ghost' | 'accent' | 'destructive' | 'quiet'
  size?: 'small' | 'medium' | 'large'
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  icon?: string
}>(), { variant: 'primary', size: 'medium', type: 'button' })

const { $gsap } = useNuxtApp()
const button = useTemplateRef<HTMLButtonElement>('button')
const spinner = useTemplateRef<HTMLElement>('spinner')
let context: gsap.Context | undefined
let rotation: gsap.core.Tween | undefined

watch(() => props.loading, loading => {
  if (loading) rotation?.play()
  else rotation?.pause(0)
})

onMounted(() => {
  const element = button.value
  const indicator = spinner.value
  if (!$gsap || !element || !indicator) return

  context = $gsap.context(() => {
    const media = $gsap.matchMedia(element)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      rotation = $gsap.to(indicator, { rotation: 360, duration: .85, ease: 'none', repeat: -1, paused: !props.loading })
      return () => { rotation = undefined }
    })
    return () => media.revert()
  }, element)
})
onUnmounted(() => context?.revert())
</script>

<template>
  <button ref="button" class="street-action" :data-variant="variant" :data-size="size" :type="type" :disabled="disabled || loading" :aria-busy="loading || undefined">
    <span v-show="loading" ref="spinner" class="loading-icon street-icon street-icon-small" aria-hidden="true">
      <Icon v-if="loading" name="ph:circle-notch" class="street-icon street-icon-small" />
    </span>
    <Icon v-if="icon && !loading" :name="icon" class="street-icon street-icon-small" aria-hidden="true" />
    <slot />
  </button>
</template>

<style scoped>
.loading-icon { display: grid; place-items: center; }
</style>
