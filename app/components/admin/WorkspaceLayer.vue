<script setup lang="ts">
import type { gsap } from 'gsap'

const props = defineProps<{ title: string; label: string; desktop: boolean; above: boolean; center?: boolean; beforeClose?: () => boolean; variant?: 'options' | 'filters'; appearance?: 'shell' }>()
const open = defineModel<boolean>({ required:true })
const anchor = defineModel<HTMLElement | null>('anchor', { required:true })
const id = useId()
const layer = useTemplateRef<HTMLElement>('layer')
const panel = useTemplateRef<HTMLElement>('panel')
const { $gsap } = useNuxtApp()
let context: gsap.Context | undefined
let animate: (() => void) | undefined
let exitTween: gsap.core.Tween | undefined
let drag: { id: number; y: number } | undefined
let returnFocus: HTMLElement | undefined

function position() {
  if (open.value && anchor.value && !anchor.value.getClientRects().length) {
    close()
    return
  }
  if (!anchor.value || !layer.value) return
  const visual = window.visualViewport
  const top = visual?.offsetTop ?? 0
  const height = visual?.height ?? document.documentElement.clientHeight
  const left = visual?.offsetLeft ?? 0
  const right = left + (visual?.width ?? document.documentElement.clientWidth)
  if (!props.desktop) {
    if (props.variant === 'filters' || props.appearance === 'shell') {
      layer.value.style.setProperty('--layer-viewport-top',top+'px')
      layer.value.style.setProperty('--layer-viewport-height',height+'px')
    }
    return
  }
  if (!layer.value.matches(':popover-open')) return
  const rect = anchor.value.getBoundingClientRect()
  const width = layer.value.offsetWidth
  if (props.appearance === 'shell' && !props.variant) {
    layer.value.style.setProperty('--layer-max-height', Math.max(0, height - 16) + 'px')
    const panelHeight = layer.value.offsetHeight
    layer.value.style.left = Math.max(left + 8, Math.min(rect.right + 12, right - width - 8)) + 'px'
    layer.value.style.top = Math.max(top + 8, Math.min(rect.bottom - panelHeight, top + height - panelHeight - 8)) + 'px'
    return
  }
  const aboveSpace = Math.max(0,Math.min(rect.top,top+height)-top-15)
  const belowSpace = Math.max(0,top+height-Math.max(rect.bottom,top)-15)
  const measured = panel.value
  const body = measured?.querySelector('.workspace-layer-body')
  const desired = (measured?.scrollHeight ?? 0) + (body ? Math.max(0,body.scrollHeight-body.clientHeight) : 0)
  const above = props.above ? aboveSpace >= desired || aboveSpace > belowSpace : belowSpace < desired && aboveSpace > belowSpace
  const space = above ? aboveSpace : belowSpace
  const fitsBesideTrigger = props.variant !== 'filters' || space >= Math.min(desired,220)
  layer.value.style.setProperty('--layer-max-height',Math.max(0,fitsBesideTrigger ? space : height-16)+'px')
  const x = props.appearance !== 'shell' && (props.above || props.variant === 'options') ? rect.left : rect.right-width
  layer.value.style.left = Math.max(left+8,Math.min(x,right-width-8))+'px'
  const y = above ? rect.top-layer.value.offsetHeight-7 : rect.bottom+7
  layer.value.style.top = Math.max(top+8,Math.min(y,top+height-layer.value.offsetHeight-8))+'px'
  layer.value.style.bottom = 'auto'
}

function close(restore = false) {
  if (props.beforeClose && !props.beforeClose()) {
    panel.value?.style.removeProperty('--layer-drag-y')
    return
  }
  const trigger = anchor.value
  const finish = () => {
    exitTween = undefined
    open.value = false
    if (restore && props.appearance === 'shell') returnFocus = trigger ?? undefined
    else if (restore) trigger?.focus({preventScroll:true})
  }
  const target = panel.value
  if (restore && props.appearance === 'shell' && !props.desktop && target && context
    && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    if (exitTween) return
    context.add(() => {
      exitTween = $gsap.to(target, {
        y: 22, opacity: .8, duration: .14, ease: 'power2.in',
        overwrite: true, clearProps: 'transform,opacity', onComplete: finish,
      })
    })
  } else finish()
}

function startDrag(event: PointerEvent) {
  if (props.appearance !== 'shell' || props.desktop || event.button !== 0
    || (event.target as Element).closest('button')) return
  drag = { id: event.pointerId, y: event.clientY }
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  if (drag?.id !== event.pointerId || !panel.value
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  panel.value.style.setProperty('--layer-drag-y', Math.max(0, event.clientY - drag.y) + 'px')
}

function finishDrag(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  const distance = event.clientY - drag.y
  drag = undefined
  if (event.type === 'pointerup' && distance >= 58) {
    close(true)
  } else {
    panel.value?.style.removeProperty('--layer-drag-y')
  }
}

async function sync(show: boolean) {
  await nextTick()
  if (show !== open.value || !layer.value) return
  if (!show) {
    if (exitTween && panel.value) {
      exitTween.kill()
      exitTween = undefined
      $gsap.set(panel.value, { clearProps: 'transform,opacity' })
    }
    drag = undefined
    panel.value?.style.removeProperty('--layer-drag-y')
  }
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
    if (show) position()
  }
  if (show) animate?.()
  else if (returnFocus) {
    returnFocus.focus({ preventScroll: true })
    returnFocus = undefined
  }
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
  window.visualViewport?.addEventListener('resize',position)
  window.visualViewport?.addEventListener('scroll',position)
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
  window.visualViewport?.removeEventListener('resize',position)
  window.visualViewport?.removeEventListener('scroll',position)
  context?.revert()
})
</script>

<template>
  <component :is="desktop ? 'div' : 'dialog'" :id="label" ref="layer" class="workspace-layer"
    :class="desktop ? 'workspace-popover' : ['workspace-sheet', { 'workspace-layer-center':center }]" :popover="desktop ? 'auto' : undefined"
    :data-variant="variant"
    :role="desktop ? 'region' : undefined" :aria-labelledby="id"
    @toggle="desktop && syncNative($event)" @close="!desktop && syncNative($event)"
    @cancel.prevent="close(true)" @keydown.esc="desktop && close(true)" @click.self="!desktop && close(true)">
    <div ref="panel" class="workspace-layer-panel">
      <header v-if="!desktop || variant==='filters'" class="workspace-layer-title"
        @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="finishDrag" @pointercancel="finishDrag">
        <h2 :id="id"><span v-if="appearance !== 'shell'" class="workspace-stripes" aria-hidden="true" />{{ title }}</h2>
        <button type="button" autofocus class="workspace-layer-close" :aria-label="$t('foundation.controls.close')" @click="close(true)">
          <Icon v-if="appearance === 'shell'" name="solar:close-circle-linear" mode="svg" aria-hidden="true" />
          <Icon v-else name="ph:x" aria-hidden="true" />
        </button>
      </header>
      <span v-else :id="id" class="sr-only">{{ title }}</span>
      <template v-if="variant==='filters'">
        <div class="workspace-layer-body"><slot /></div>
        <footer v-if="$slots.footer" class="workspace-layer-footer"><slot name="footer" /></footer>
      </template>
      <slot v-else />
    </div>
  </component>
</template>
