<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

const { t, pieceName, formatPrice } = useShopText()
const { lines, isOpen, hasChanged, count, subtotal, add, removeOne, removeLine } = useShopCart()
const { $gsap } = useNuxtApp()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const backdrop = useTemplateRef<HTMLElement>('backdrop')
const panel = useTemplateRef<HTMLElement>('panel')
const whatsappUrl = useShopWhatsApp()
let ctx: gsap.Context | undefined
let drawer: gsap.core.Timeline | undefined

const whatsappOrderUrl = computed(() => {
  if (import.meta.dev || !whatsappUrl || !lines.value.length) return ''

  const items = lines.value.map(({ piece, size, quantity }) =>
    t(size ? 'whatsapp.lineWithSize' : 'whatsapp.line', {
      name: pieceName(piece), size, quantity, total: formatPrice(piece.price * quantity),
    }),
  )
  const message = [
    t('whatsapp.greeting', { shop: t('brand') }),
    '',
    ...items,
    '',
    t('whatsapp.subtotal', { total: formatPrice(subtotal.value) }),
    t('whatsapp.question'),
  ].join('\n')
  return `${whatsappUrl}?text=${encodeURIComponent(message)}`
})

function updateDrawer(opening: boolean) {
  const modal = dialog.value
  const surface = panel.value
  const shade = backdrop.value
  if (!modal || !surface || !shade) return
  if (opening && !modal.open) modal.showModal()
  if (!modal.open) return

  drawer?.kill()
  const done = () => { if (!isOpen.value) modal.close() }
  if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }

  ctx.add(() => {
    drawer = $gsap.timeline({ defaults: { ease: 'power2.out' }, onComplete: done })
    if (opening) {
      drawer.fromTo(shade, { opacity: 0 }, { opacity: 1, duration: .23 })
        .fromTo(surface, { xPercent: 105 }, { xPercent: 0, duration: .32 }, 0)
      const rows = surface.querySelectorAll('[data-cart-row]')
      if (rows.length) drawer.fromTo(rows, { autoAlpha: 0, x: 12 }, {
        autoAlpha: 1, x: 0, duration: .3, stagger: .05, clearProps: 'opacity,visibility,transform',
      }, .14)
    } else {
      drawer.to(surface, { xPercent: 105, duration: .22 }, 0)
        .to(shade, { opacity: 0, duration: .22 }, 0)
    }
    drawer.set([shade, surface], { clearProps: 'opacity,transform' })
  })
}

onMounted(() => {
  if (!dialog.value || !$gsap) return
  ctx = $gsap.context(() => {}, dialog.value)
  if (isOpen.value) updateDrawer(true)
})
onUnmounted(() => ctx?.revert())
watch(isOpen, updateDrawer, { flush: 'post' })
</script>

<template>
  <p class="sr-only" role="status">{{ hasChanged ? t('cart.updated', { quantity: t('cart.itemCount', count) }) : '' }}</p>
  <dialog id="lookbook-cart" ref="dialog" class="commerce-cart" aria-labelledby="cart-title" @cancel.prevent="isOpen = false">
    <div ref="backdrop" class="commerce-cart-scrim" aria-hidden="true" @click="isOpen = false" />
    <div ref="panel" class="commerce-cart-panel">
      <header class="commerce-cart-heading">
        <div>
          <h2 id="cart-title">{{ t('cart.title') }}</h2>
          <p>{{ t('cart.itemCount', count) }}</p>
        </div>
        <StreetIconButton icon="ph:x-bold" :label="t('cart.close')" autofocus @click="isOpen = false" />
      </header>
      <div v-if="!lines.length" class="commerce-cart-empty">
        <div class="commerce-cart-emblem"><Icon name="ph:shopping-bag" aria-hidden="true" /></div>
        <h3>{{ t('cart.empty') }}</h3>
        <p>{{ t('modern.emptyCartCopy') }}</p>
        <NuxtLink :to="storefront.collections" class="commerce-cart-primary" @click="isOpen = false">{{ t('modern.discoverShop') }}</NuxtLink>
      </div>
      <template v-else>
        <ul class="commerce-cart-items">
          <li v-for="line in lines" :key="line.piece.id + '/' + line.size" class="commerce-cart-row" data-cart-row>
            <img :src="line.piece.images[0]" alt="" width="88" height="88" loading="lazy">
            <div class="commerce-cart-details">
              <strong>{{ pieceName(line.piece) }}</strong>
              <p v-if="line.size">{{ t('modern.cartSize', { size: line.size }) }}</p>
              <StreetPriceDisplay :amount="line.piece.price * line.quantity" />
              <div class="commerce-cart-actions">
                <StreetQuantityStepper :model-value="line.quantity" :label="t('modern.cartQuantity', { name: pieceName(line.piece) })" @update:model-value="$event > line.quantity ? add(line.piece, line.size) : removeOne(line)" />
                <StreetIconButton icon="ph:trash" :label="t('modern.removeLine', { name: pieceName(line.piece) })" @click="removeLine(line)" />
              </div>
            </div>
          </li>
        </ul>
        <footer class="commerce-cart-summary">
          <div><strong>{{ t('cart.subtotal') }}</strong><StreetPriceDisplay :amount="subtotal" /></div>
          <p>{{ t('modern.cartTerms') }}</p>
          <a v-if="whatsappOrderUrl" :href="whatsappOrderUrl" class="commerce-cart-primary" target="_blank" rel="noopener noreferrer">
            <WhatsAppLogo /> {{ t('modern.orderWhatsApp') }}
          </a>
          <p v-else>{{ t('cart.unavailable') }}</p>
          <button class="commerce-cart-secondary" type="button" @click="isOpen = false">{{ t('modern.continueShopping') }}</button>
        </footer>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.commerce-cart { position:fixed; inset:0; margin:0; padding:0; width:100%; max-width:none; height:100dvh; max-height:none; background:transparent; color:#181818; overflow:hidden; }
.commerce-cart::backdrop { background:transparent; }
.commerce-cart-scrim { position:absolute; inset:0; background:#18181865; }
.commerce-cart-panel { position:absolute; inset:0 0 0 auto; width:min(100%,31rem); background:#fff; display:grid; grid-template-rows:auto minmax(0,1fr) auto; }
.commerce-cart-heading,.commerce-cart-items,.commerce-cart-summary { padding-inline:max(clamp(1rem,4vw,1.75rem),env(safe-area-inset-right)); }
.commerce-cart-heading { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding-block:calc(1rem + env(safe-area-inset-top)) .9rem; border-bottom:1px solid #eaeaea; }
.commerce-cart-heading h2,.commerce-cart-empty h3 { font:750 clamp(1.55rem,5vw,2rem)/1.05 var(--street-font-display); letter-spacing:-.045em; }
.commerce-cart-heading p,.commerce-cart-details p,.commerce-cart-summary p,.commerce-cart-empty p { color:#5d5d5d; font-size:.875rem; }
.commerce-cart-heading p { margin-top:.3rem; }
.commerce-cart-empty { place-self:center; text-align:center; display:grid; justify-items:center; gap:.8rem; max-width:27ch; margin:1rem; }
.commerce-cart-emblem { display:grid; place-items:center; color:var(--street-accent-ink); background:#fcf0e9; border-radius:50%; width:5.5rem; aspect-ratio:1; font-size:2.3rem; margin-bottom:.25rem; }
.commerce-cart-items { overflow:auto; overscroll-behavior:contain; }
.commerce-cart-row { display:grid; grid-template-columns:clamp(3.75rem,18vw,5.5rem) minmax(0,1fr); gap:clamp(.7rem,3vw,1rem); padding-block:1rem; border-bottom:1px solid #eaeaea; }
.commerce-cart-row img { width:100%; aspect-ratio:1; object-fit:cover; border-radius:8px; }
.commerce-cart-details { display:grid; justify-items:start; align-content:start; gap:.22rem; overflow-wrap:anywhere; }
.commerce-cart-actions { display:flex; align-items:center; gap:.4rem; margin-top:.2rem; }
.commerce-cart-actions :deep(.street-label) { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
.commerce-cart-actions :deep(.quantity-control) { grid-template-columns:auto minmax(1.65rem,auto) auto; border-color:#c8c8c8; }
.commerce-cart-summary { display:grid; gap:.55rem; border-top:1px solid #eaeaea; padding-block:.9rem calc(.75rem + env(safe-area-inset-bottom)); }
.commerce-cart-summary > div { display:flex; justify-content:space-between; align-items:baseline; gap:.5rem; }
.commerce-cart-primary,.commerce-cart-secondary { min-height:44px; display:flex; align-items:center; justify-content:center; gap:.5rem; padding:.5rem 1rem; border-radius:8px; font-weight:680; text-align:center; }
.commerce-cart-primary { background:#181818; color:white; }
.commerce-cart-primary:hover { background:#343434; }
.commerce-cart-secondary:hover { background:#f5f5f5; }
@media (max-height:530px) { .commerce-cart-empty { align-self:start; } .commerce-cart-panel:has(.commerce-cart-empty) { overflow:auto; } }
</style>
