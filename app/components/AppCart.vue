<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

const { t, pieceName, formatPrice } = useShopText()
const { lines, isOpen, hasChanged, count, subtotal, add, removeOne, removeLine } = useShopCart()
const { $gsap } = useNuxtApp()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const backdrop = useTemplateRef<HTMLElement>('backdrop')
const panel = useTemplateRef<HTMLElement>('panel')
const makeWhatsAppOrder = useWhatsAppOrder()
let ctx: gsap.Context | undefined
let drawer: gsap.core.Timeline | undefined

const whatsappOrderUrl = computed(() => {
  if (!lines.value.length) return ''

  const items = lines.value.map(({ piece, size, quantity, color }) =>
    t(size || color ? 'whatsapp.lineWithSize' : 'whatsapp.line', {
      name: pieceName(piece), size: [size, color].filter(Boolean).join(' / '), quantity, total: formatPrice(piece.price * quantity),
    }),
  )
  return makeWhatsAppOrder([
    t('whatsapp.greeting', { shop: t('brand') }),
    '',
    ...items,
    '',
    t('whatsapp.subtotal', { total: formatPrice(subtotal.value) }),
    t('whatsapp.question'),
  ])
})

let reducedMotion: MediaQueryList | undefined

function resetDrawer() {
  ctx?.revert()
  drawer = undefined
}

function settleDrawer() {
  resetDrawer()
  if (!isOpen.value) dialog.value?.close()
}

function updateDrawer(opening: boolean) {
  const modal = dialog.value
  const surface = panel.value
  const shade = backdrop.value
  if (!modal || !surface || !shade) return
  if (opening && !modal.open) modal.showModal()
  if (!modal.open) return

  if (!ctx || reducedMotion?.matches) {
    settleDrawer()
    return
  }

  if (!opening) {
    if (drawer && drawer.progress() > 0) drawer.timeScale(2).reverse()
    else settleDrawer()
    return
  }

  if (!drawer) {
    ctx.add(() => {
      const header = surface.querySelector('[data-cart-heading]')
      const rows = Array.from(surface.querySelectorAll('[data-cart-row]')).slice(0, 7)
      const summary = surface.querySelector('[data-cart-summary]')
      const empty = surface.querySelector('[data-cart-empty]')
      drawer = $gsap.timeline({
        paused: true,
        defaults: { ease: 'power3.out' },
        onReverseComplete: () => { if (!isOpen.value) settleDrawer() },
      })
        .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: .26 }, 0)
        .fromTo(surface, { xPercent: 100 }, { xPercent: 0, duration: .34 }, 0)
      if (header) drawer.fromTo(header, { y: -9, opacity: .58 }, { y: 0, opacity: 1, duration: .23 }, .06)
      if (empty) drawer.fromTo(empty, { y: 16, scale: .96, opacity: .45 }, { y: 0, scale: 1, opacity: 1, duration: .29 }, .12)
      if (rows.length) drawer.fromTo(rows, { x: 12, opacity: .52 }, {
        x: 0, opacity: 1, duration: .21, stagger: { amount: .09 },
      }, .11)
      if (summary) drawer.fromTo(summary, { y: 12, opacity: .65 }, { y: 0, opacity: 1, duration: .22 }, .19)
    })
  }
  drawer?.timeScale(1).play()
}

onMounted(() => {
  if (!dialog.value || !$gsap) return
  ctx = $gsap.context(() => {}, dialog.value)
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.addEventListener('change', settleDrawer)
  if (isOpen.value) updateDrawer(true)
})
onBeforeUnmount(() => dialog.value?.close())
onUnmounted(() => {
  reducedMotion?.removeEventListener('change', settleDrawer)
  resetDrawer()
})
watch(isOpen, updateDrawer, { flush: 'post' })
</script>

<template>
  <p class="sr-only" role="status">{{ hasChanged ? t('cart.updated', { quantity: t('cart.itemCount', count) }) : '' }}</p>
  <dialog id="lookbook-cart" ref="dialog" class="commerce-cart" data-retail-surface="dark" aria-labelledby="cart-title" @cancel.prevent="isOpen = false">
    <div ref="backdrop" class="commerce-cart-scrim" aria-hidden="true" @click="isOpen = false" />
    <div ref="panel" class="commerce-cart-panel">
      <header class="commerce-cart-heading" data-cart-heading>
        <div>
          <h2 id="cart-title" class="commerce-overlay-title" tabindex="-1" autofocus>{{ t('cart.title') }}</h2>
          <p>{{ t('cart.itemCount', count) }}</p>
        </div>
        <StreetIconButton class="commerce-overlay-control" icon="ph:x-bold" :label="t('cart.close')" @click="isOpen = false" />
      </header>
      <div v-if="!lines.length" class="commerce-cart-empty" data-cart-empty>
        <div class="commerce-cart-emblem"><Icon name="ph:shopping-bag" aria-hidden="true" /></div>
        <h3>{{ t('cart.empty') }}</h3>
        <p>{{ t('modern.emptyCartCopy') }}</p>
        <NuxtLink :to="storefront.collections" class="commerce-cart-primary" @click="isOpen = false">{{ t('modern.discoverShop') }}</NuxtLink>
      </div>
      <template v-else>
        <ul class="commerce-cart-items">
          <li v-for="line in lines" :key="line.piece.id + '/' + line.size + '/' + (line.color ?? '')" class="commerce-cart-row" data-cart-row>
            <img :src="line.piece.images[0]" alt="" width="88" height="88" loading="lazy">
            <div class="commerce-cart-details">
              <strong>{{ pieceName(line.piece) }}</strong>
              <p v-if="line.size || line.color">{{ [line.size && t('modern.cartSize', { size: line.size }), line.color].filter(Boolean).join(' / ') }}</p>
              <StreetPriceDisplay :amount="line.piece.price * line.quantity" />
              <div class="commerce-cart-actions">
                <StreetQuantityStepper :model-value="line.quantity" :label="t('modern.cartQuantity', { name: pieceName(line.piece) })" @update:model-value="$event > line.quantity ? add(line.piece, line.size, 1, line.color) : removeOne(line)" />
                <StreetIconButton class="commerce-cart-remove" icon="ph:trash" :label="t('modern.removeLine', { name: pieceName(line.piece) })" @click="removeLine(line)" />
              </div>
            </div>
          </li>
        </ul>
        <footer class="commerce-cart-summary" data-cart-summary>
          <div><strong>{{ t('cart.subtotal') }}</strong><StreetPriceDisplay :amount="subtotal" /></div>
          <p>{{ t('modern.cartTerms') }}</p>
          <a v-if="whatsappOrderUrl" :href="whatsappOrderUrl" class="commerce-cart-primary" target="_blank" rel="noopener noreferrer">
            <WhatsAppLogo /> {{ t('modern.orderWhatsApp') }}
          </a>
          <button v-else type="button" class="commerce-cart-primary" disabled aria-describedby="cart-whatsapp-status">
            <WhatsAppLogo /> {{ t('modern.orderWhatsApp') }}
          </button>
          <p v-if="!whatsappOrderUrl" id="cart-whatsapp-status" class="commerce-cart-whatsapp-status">{{ t('cart.unavailable') }}</p>
          <button class="commerce-cart-secondary" type="button" @click="isOpen = false">{{ t('modern.continueShopping') }}</button>
        </footer>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.commerce-cart { position:fixed; inset:0; margin:0; padding:0; width:100%; max-width:none; height:100dvh; max-height:none; background:transparent; color:var(--street-text); overflow:hidden; }
.commerce-cart::backdrop { background:transparent; }
.commerce-cart-scrim { position:absolute; inset:0; background:#18181865; }
.commerce-cart-panel { position:absolute; inset:0 0 0 auto; width:min(100%,31rem); background:var(--street-page); display:grid; grid-template-rows:auto minmax(0,1fr) auto; }
.commerce-cart-heading,.commerce-cart-items,.commerce-cart-summary { padding-inline:max(clamp(1rem,4vw,1.75rem),env(safe-area-inset-right)); }
.commerce-cart-heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding-block:calc(1rem + env(safe-area-inset-top)) .9rem; border-bottom:1px solid var(--street-border); }
.commerce-cart-heading h2,.commerce-cart-empty h3 { font:600 clamp(1.55rem,5vw,2rem)/1.15 var(--street-font-display); letter-spacing:normal; }
.commerce-cart-heading p,.commerce-cart-details p,.commerce-cart-summary p,.commerce-cart-empty p { color:var(--street-text-muted); font-size:.875rem; }
.commerce-cart-heading p { margin-top:.3rem; }
.commerce-cart-empty { place-self:center; text-align:center; display:grid; justify-items:center; gap:.8rem; max-width:27ch; margin:1rem; }
.commerce-cart-emblem { display:grid; place-items:center; color:var(--street-accent-ink); background:var(--street-accent-soft); border-radius:50%; width:5.5rem; aspect-ratio:1; font-size:2.3rem; margin-bottom:.25rem; }
.commerce-cart-items { overflow:auto; overscroll-behavior:contain; }
.commerce-cart-row { display:grid; grid-template-columns:clamp(3.75rem,18vw,5.5rem) minmax(0,1fr); align-items:center; gap:.72rem; padding:.62rem; border:1px solid #ffffff23; border-radius:12px; background:var(--street-surface); margin-block:.68rem; }
.commerce-cart-row img { width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px; }
.commerce-cart-details { display:grid; justify-items:start; align-content:center; gap:.12rem; overflow-wrap:anywhere; }
.commerce-cart-details strong { font-size:.92rem; font-weight:650; line-height:1.35; }
.commerce-cart-details :deep(.street-price) { font-weight:750; font-size:.94rem; }
.commerce-cart-actions { display:flex; align-items:center; justify-content:space-between; width:100%; margin-top:.1rem; }
.commerce-cart-remove { flex:none; }
@media(min-width:500px) {
  .commerce-cart-details { grid-template-columns:minmax(0,1fr) auto; column-gap:.4rem; }
  .commerce-cart-details > :not(.commerce-cart-actions) { grid-column:1; }
  .commerce-cart-actions { grid-column:2; grid-row:1 / span 3; align-self:center; margin:0; }
}
.commerce-cart-actions :deep(.street-label) { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
.commerce-cart-summary { display:grid; gap:.55rem; border-top:1px solid var(--street-border); padding-block:.9rem calc(.75rem + env(safe-area-inset-bottom)); }
.commerce-cart-summary > div { display:flex; justify-content:space-between; align-items:baseline; gap:.5rem; }
.commerce-cart-primary,.commerce-cart-secondary { min-height:44px; display:flex; align-items:center; justify-content:center; gap:.5rem; padding:.5rem 1rem; border-radius:8px; font-weight:680; text-align:center; }
.commerce-cart-primary { background:var(--street-action); color:var(--street-on-action); }
.commerce-cart-primary:not(:disabled):hover { background:var(--street-action-hover); }
.commerce-cart-primary:disabled { background:#713b24; color:var(--street-text); }
.commerce-cart-summary .commerce-cart-whatsapp-status { font-size:.75rem; text-align:center; }
.commerce-cart-secondary:hover { background:var(--street-surface-subtle); }
@media (max-height:530px) { .commerce-cart-empty { align-self:start; } .commerce-cart-panel:has(.commerce-cart-empty) { overflow:auto; } }
</style>
