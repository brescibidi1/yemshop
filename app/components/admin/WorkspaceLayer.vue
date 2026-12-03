<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{ title: string; label: string; desktop: boolean; above: boolean; center?: boolean }>()
const open = defineModel<boolean>({ required:true })
const anchor = defineModel<HTMLElement | null>('anchor', { required:true })
const id = useId()
const layer = useTemplateRef<HTMLElement>('layer')
const panel = useTemplateRef<HTMLElement>('panel')
const { $gsap } = useNuxtApp()
let context: gsap.Context | undefined
let animate: (() => void) | undefined

function position() {
  if (open.value && anchor.value && !anchor.value.getClientRects().length) {
    close()
    return
  }
  if (!props.desktop || !anchor.value || !layer.value?.matches(':popover-open')) return
  const rect = anchor.value.getBoundingClientRect()
  const width = layer.value.offsetWidth
  const viewport = document.documentElement
  const below = viewport.clientHeight - rect.bottom
  const above = props.above ? rect.top >= 150 || rect.top >= below : below < 150 && rect.top > below
  const available = above ? rect.top : below
  layer.value.style.setProperty('--layer-max-height', Math.max(40,available - 16) + 'px')
  layer.value.style.left = Math.max(8,Math.min(props.above ? rect.left : rect.right-width,viewport.clientWidth-width-8)) + 'px'
  layer.value.style.top = above ? 'auto' : rect.bottom+7+'px'
  layer.value.style.bottom = above ? viewport.clientHeight-rect.top+7+'px' : 'auto'
}

function close(restore = false) {
  const trigger = anchor.value
  open.value=false
  if (restore) trigger?.focus({preventScroll:true})
}

async function sync(show: boolean) {
  await nextTick()
  if (show !== open.value || !layer.value) return
  const element = layer.value
  if (props.desktop) {
    if (show && !element.matches(':popover-open')) {
      element.showPopover({source:anchor.value ?? undefined})
      position()
      panel.value?.querySelector<HTMLElement>('a,button')?.focus({preventScroll:true})
    } else if (!show && element.matches(':popover-open')) element.hidePopover()
    else if (show) position()
  } else {
    const dialog = element as HTMLDialogElement
    if (show && !dialog.open) dialog.showModal()
    else if (!show && dialog.open) dialog.close()
  }
  if (show) animate?.()
}

function syncNative(event: Event) {
  const element = layer.value
  if (event.currentTarget !== element) return
  if (element && !(props.desktop ? element.matches(':popover-open') : (element as HTMLDialogElement).open)) open.value=false
}

watch([open,anchor,()=>props.desktop],([show]) => sync(show),{flush:'post'})
onMounted(() => {
  window.addEventListener('resize',position)
  window.addEventListener('scroll',position,{passive:true})
  context = $gsap?.context(() => {}, document.documentElement)
  animate = () => context?.add(() => {
    if (!panel.value || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    $gsap.fromTo(panel.value,{y:props.desktop ? (props.above ? 5 : -5) : 34,opacity:.55},{
      y:0,opacity:1,duration:props.desktop ? .18 : .26,ease:'power2.out',clearProps:'transform,opacity',overwrite:true,
    })
  })
})
onUnmounted(() => {
  window.removeEventListener('resize',position)
  window.removeEventListener('scroll',position)
  context?.revert()
})
</script>

<template>
  <component :is="desktop ? 'div' : 'dialog'" :id="label" ref="layer" class="workspace-layer"
    :class="desktop ? 'workspace-popover' : ['workspace-sheet', { 'workspace-layer-center':center }]" :popover="desktop ? 'auto' : undefined"
    :role="desktop ? 'region' : undefined" :aria-labelledby="id"
    @toggle="desktop && syncNative($event)" @close="!desktop && syncNative($event)"
    @cancel.prevent="close(true)" @keydown.esc="desktop && close(true)" @click.self="!desktop && close(true)">
    <div ref="panel" class="workspace-layer-panel">
      <header v-if="!desktop" class="workspace-layer-title">
        <h2 :id="id"><span class="workspace-stripes" aria-hidden="true" />{{ title }}</h2>
        <button type="button" autofocus class="workspace-layer-close" :aria-label="$t('foundation.controls.close')" @click="close(true)">
          <Icon name="ph:x" aria-hidden="true" />
        </button>
      </header>
      <span v-else :id="id" class="sr-only">{{ title }}</span>
      <slot />
    </div>
  </component>
</template>
