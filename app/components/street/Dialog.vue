<script setup lang="ts">
import type { gsap } from 'gsap'
import { streetMotion } from '~/data/street-motion'

const props = withDefaults(defineProps<{ title: string; description?: string; sequence?: boolean; placement?: 'center' | 'end' | 'bottom' }>(), { placement: 'center' })
const focusTitle = computed(() => props.sequence || props.placement === 'bottom')
const open = defineModel<boolean>({ required: true })
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const panel = useTemplateRef<HTMLElement>('panel')
const id = useId()
let context: gsap.Context | undefined
let animate: ((opening: boolean) => void) | undefined

function sync(opening: boolean) {
  const element = dialog.value
  if (!element?.isConnected) return
  if (opening && !element.open) {
    element.showModal()
    if (props.sequence) {
      const content = panel.value?.querySelector('.overlay-content')
      if (content) content.scrollTop = 0
    }
  }
  if (animate) animate(opening)
  else if (!opening && element.open) element.close()
}

function restoreState() {
  if (!dialog.value?.open) open.value = false
}

watch(open, sync, { flush: 'post' })
onMounted(() => {
  const element = dialog.value
  const surface = panel.value
  if (!element || !surface || !$gsap) { sync(open.value); return }

  context = $gsap.context(() => {
    const media = $gsap.matchMedia(element)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const animation = $gsap.timeline({
        paused: true,
        onReverseComplete: () => { if (!open.value && element.open) element.close() },
      })

      if (props.sequence) {
        const logo = surface.querySelector('.overlay-heading h2')
        const close = surface.querySelector('.overlay-heading .street-icon')
        animation
          .fromTo(surface, { clipPath: 'inset(0 0 0 100%)' }, {
            clipPath: 'inset(0 0 0 0%)', duration: .34, ease: 'power3.out', immediateRender: false,
          })
          .fromTo(surface.querySelectorAll('[data-menu-label]'), { yPercent: 112 }, {
            yPercent: 0, duration: .25, stagger: .024, ease: 'power3.out', immediateRender: false,
          }, .105)
          .fromTo(surface.querySelectorAll('[data-menu-image]'), { x: 22, opacity: .25 }, {
            x: 0, opacity: 1, duration: .28, stagger: .023, ease: 'power3.out', immediateRender: false,
          }, .09)
          .fromTo(surface.querySelectorAll('[data-dialog-enter]'), { y: 9, opacity: .4 }, {
            y: 0, opacity: 1, duration: .21, stagger: .06, ease: 'power2.out', immediateRender: false,
          }, .08)
        if (logo) animation.fromTo(logo, { x: 14, opacity: .35 }, {
          x: 0, opacity: 1, duration: .22, ease: 'power2.out', immediateRender: false,
        }, .055)
        if (close) animation.fromTo(close, { rotation: -45, scale: .72 }, {
          rotation: 0, scale: 1, duration: .22, ease: 'power2.out', immediateRender: false,
        }, .09)
      } else {
        const start = props.placement === 'bottom' ? { yPercent: 100 } : props.placement === 'end' ? { xPercent: 100 } : { y: streetMotion.distance.entrance, opacity: 0 }
        animation.fromTo(surface, start, {
          xPercent: 0,
          y: 0,
          ...(props.placement === 'bottom' ? { yPercent: 0 } : {}),
          opacity: 1,
          duration: streetMotion.duration.overlay,
          ease: streetMotion.ease.entrance,
          immediateRender: false,
        })
      }

      if (element.open && open.value) animation.progress(1)
      animate = (opening) => {
        if (opening) animation.timeScale(1).play()
        else if (animation.progress() > 0) animation.timeScale(animation.duration() / (props.sequence ? .27 : streetMotion.duration.exit)).reverse()
        else if (element.open) element.close()
      }
      return () => {
        animate = undefined
        if (!open.value && element.open) element.close()
      }
    })
    return () => media.revert()
  }, element)
  sync(open.value)
})

onBeforeUnmount(() => dialog.value?.close())
onUnmounted(() => context?.revert())
</script>

<template>
  <dialog
    ref="dialog"
    class="street-overlay"
    :data-placement="placement"
    :aria-labelledby="id"
    :aria-describedby="description ? id + '-description' : undefined"
    @cancel.prevent="open = false"
    @click.self="open = false"
    @close="restoreState"
  >
    <div ref="panel" class="overlay-panel">
      <header class="overlay-heading">
        <h2 :id="id" class="street-h3" :class="{ 'commerce-overlay-title': focusTitle }" :tabindex="focusTitle ? -1 : undefined" :autofocus="focusTitle"><slot name="title">{{ title }}</slot></h2>
        <StreetIconButton :class="focusTitle ? 'commerce-overlay-control' : undefined" icon="ph:x-bold" :label="t('foundation.controls.close')" :autofocus="!focusTitle" @click="open = false" />
      </header>
      <div class="overlay-content">
        <p v-if="description" :id="id + '-description'">{{ description }}</p>
        <slot />
      </div>
      <footer v-if="$slots.actions" class="overlay-actions"><slot name="actions" /></footer>
    </div>
  </dialog>
</template>

<style scoped>
.street-overlay { position: fixed; inset: 0; width: 100%; height: 100dvh; max-width: none; max-height: none; padding: var(--street-gutter); background: transparent; color: inherit; }
.street-overlay[open] { display: grid; place-items: center; }
.street-overlay::backdrop { background: var(--street-scrim); }
.overlay-panel {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: var(--street-space-4);
  width: min(100%, 32rem);
  max-height: 100%;
  padding: clamp(1rem, 4vw, 2rem);
  border-radius: var(--street-radius-media);
  background: var(--street-surface);
  box-shadow: var(--street-shadow-overlay);
}
.overlay-heading, .overlay-actions { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--street-space-2); }
.overlay-heading { flex-wrap: nowrap; }
.overlay-content { overflow: auto; overscroll-behavior: contain; }
.overlay-content > p { margin-bottom: var(--street-space-3); }
.street-overlay[data-placement="end"] { padding: 0; overflow: hidden; }
.street-overlay[data-placement="end"][open] { place-items: stretch end; }
[data-placement="end"] .overlay-panel { width: min(100%, 29rem); height: 100%; border-radius: 0; border-inline-start: var(--street-line) solid var(--street-border); }
.street-overlay[data-placement="bottom"] { padding:0; overflow:hidden; }
.street-overlay[data-placement="bottom"][open] { place-items:end center; }
[data-placement="bottom"] .overlay-panel { max-height: min(85dvh, 42rem); width:min(100%,36rem); border-radius:16px 16px 0 0; padding-bottom:max(1rem,env(safe-area-inset-bottom)); background:white; }
</style>
