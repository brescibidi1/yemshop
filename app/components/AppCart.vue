<script setup lang="ts">
import type { gsap } from 'gsap'
import { cartLineKey } from '~/composables/useShopCart'
import { storefront } from '~/data/storefront'

const { t } = useI18n()
const { lines, isOpen, hasChanged, count } = useShopCart()
const { $gsap } = useNuxtApp()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const backdrop = useTemplateRef<HTMLElement>('backdrop')
const panel = useTemplateRef<HTMLElement>('panel')
let ctx: gsap.Context | undefined
let drawer: gsap.core.Timeline | undefined
let reduced: MediaQueryList | undefined

function settle() {
  drawer?.revert()
  drawer = undefined
  if (!isOpen.value) dialog.value?.close()
}

function leaveEmptyCart(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  isOpen.value = false
  settle()
}

function updateDrawer(opening: boolean) {
  if (!dialog.value || !panel.value || !backdrop.value) return
  if (opening && !dialog.value.open) dialog.value.showModal()
  if (!dialog.value.open) return
  if (!ctx || reduced?.matches) { settle(); return }

  if (!opening) {
    if (drawer?.progress()) drawer.timeScale(1.7).reverse()
    else settle()
    return
  }

  if (!drawer) ctx.add(() => {
    const mobile = window.matchMedia('(max-width: 600px)').matches
    drawer = $gsap.timeline({ paused:true, onReverseComplete:() => { if (!isOpen.value) settle() } })
      .fromTo(backdrop.value, { opacity:0 }, { opacity:1, duration:.23 }, 0)
      .fromTo(panel.value, mobile ? { yPercent:100 } : { xPercent:100 }, {
        xPercent:0, yPercent:0, duration:.32, ease:'power3.out',
      }, 0)
    const content = panel.value?.querySelectorAll('.commerce-cart-heading, .commerce-cart-body, .commerce-cart-summary')
    if (content?.length) drawer.fromTo(content, { opacity:.55 }, { opacity:1, duration:.19, stagger:.025 }, .07)
  })
  drawer?.timeScale(1).play()
}

watch(isOpen, updateDrawer, { flush:'post' })
onMounted(() => {
  if (!dialog.value || !$gsap) return
  ctx = $gsap.context(() => {}, dialog.value)
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  reduced.addEventListener('change', settle)
  if (isOpen.value) updateDrawer(true)
})
onBeforeUnmount(() => dialog.value?.close())
onUnmounted(() => {
  reduced?.removeEventListener('change', settle)
  ctx?.revert()
})
</script>

<template>
  <p class="sr-only" role="status">{{ hasChanged ? t('cart.updated', { quantity: t('cart.itemCount', count) }) : '' }}</p>
  <dialog id="lookbook-cart" ref="dialog" class="commerce-cart" data-retail-surface="dark" aria-labelledby="cart-title" @cancel.prevent="isOpen = false" @close="isOpen = false">
    <div ref="backdrop" class="commerce-cart-scrim" aria-hidden="true" @click="isOpen = false" />
    <div ref="panel" class="commerce-cart-panel">
      <header class="commerce-cart-heading">
        <div>
          <h2 id="cart-title" class="commerce-overlay-title" tabindex="-1" autofocus>{{ t('cart.title') }}</h2>
          <p>{{ t('cart.itemCount', count) }}</p>
        </div>
        <StreetIconButton class="commerce-overlay-control" icon="ph:x-bold" :label="t('cart.close')" @click="isOpen = false" />
      </header>
      <div class="commerce-cart-body">
        <TransitionGroup name="cart-row" tag="ul" class="cart-line-list" :aria-label="t('cart.items')">
          <CartLineItem v-for="line in lines" :key="cartLineKey(line)" :line="line" quick @navigate="isOpen = false" />
        </TransitionGroup>
        <Transition name="cart-empty">
          <CartEmptyState v-if="!lines.length" :active="isOpen" quick @navigate="leaveEmptyCart" />
        </Transition>
      </div>
      <CartTotals v-if="lines.length" drawer class="commerce-cart-summary">
        <NuxtLink :to="storefront.cart" class="cart-detail-link" @click="isOpen = false">{{ t('cart.view') }} <Icon name="ph:arrow-right-bold" aria-hidden="true" /></NuxtLink>
        <button class="cart-continue" type="button" @click="isOpen = false">{{ t('modern.continueShopping') }}</button>
      </CartTotals>
    </div>
  </dialog>
</template>

<style scoped>
.commerce-cart { position:fixed; inset:0; margin:0; padding:0; width:100%; max-width:none; height:100dvh; max-height:none; background:transparent; color:var(--street-text); overflow:hidden; }
:global(html:has(.commerce-cart[open])) { overflow:hidden; }
.commerce-cart::backdrop { background:transparent; }
.commerce-cart-scrim { position:absolute; inset:0; background:var(--street-scrim); }
.commerce-cart-panel { position:absolute; inset:0 0 0 auto; width:min(100%,30rem); background:var(--street-page); display:grid; grid-template-rows:auto minmax(0,1fr) auto; }
.commerce-cart-heading,.commerce-cart-body,.commerce-cart-summary { padding-inline:max(clamp(.85rem,4vw,1.5rem),env(safe-area-inset-right),env(safe-area-inset-left)); }
.commerce-cart-heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding-block:calc(.72rem + env(safe-area-inset-top)) .7rem; border-bottom:1px solid var(--street-border); }
.commerce-cart-heading h2 { font:600 clamp(1.6rem,5vw,2rem)/1.12 var(--street-font-display); }
.commerce-cart-heading p { margin-top:.24rem; color:var(--street-text-muted); font-size:.76rem; }
.commerce-cart-body { display:flex; flex-direction:column; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--street-text-muted) transparent; }
.commerce-cart-summary { gap:.45rem; padding-block:.72rem max(.45rem,env(safe-area-inset-bottom)); border-top:1px solid var(--street-border); }
.cart-detail-link,.cart-continue { display:flex; min-height:44px; align-items:center; justify-content:center; gap:.43rem; border-radius:.55rem; font-size:.8rem; font-weight:700; }
.cart-detail-link { background:var(--street-surface-subtle); }
.cart-continue { color:var(--street-text-muted); }
.cart-continue:hover,.cart-detail-link:hover { color:var(--street-accent-ink); }
@media(max-width:600px) { .commerce-cart-panel { width:100%; } }
@media(max-height:450px) { .commerce-cart-panel { grid-template-rows:auto minmax(90px,1fr) auto; overflow:auto; } }
</style>
