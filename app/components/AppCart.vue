<script setup lang="ts">
import type { gsap } from 'gsap'

const { t, pieceName, formatPrice } = useShopText()
const { lines, isOpen, hasChanged, count, subtotal, removeOne } = useShopCart()
const { $gsap } = useNuxtApp()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const backdrop = useTemplateRef<HTMLElement>('backdrop')
const panel = useTemplateRef<HTMLElement>('panel')
const whatsappUrl = useShopWhatsApp()
let ctx: gsap.Context | undefined
let drawer: gsap.core.Timeline | undefined

const whatsappOrderUrl = computed(() => {
  if (!whatsappUrl || !lines.value.length) return ''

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
    drawer = $gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: done })
    if (opening) {
      drawer.fromTo(shade, { opacity: 0 }, { opacity: 1, duration: .34 })
        .fromTo(surface, { xPercent: 105 }, { xPercent: 0, duration: .54 }, 0)
      const rows = surface.querySelectorAll('[data-cart-row]')
      if (rows.length) drawer.fromTo(rows, { autoAlpha: 0, x: 12 }, {
        autoAlpha: 1, x: 0, duration: .3, stagger: .05, clearProps: 'opacity,visibility,transform',
      }, .29)
    } else {
      drawer.to(surface, { xPercent: 105, duration: .39 }, 0)
        .to(shade, { opacity: 0, duration: .37 }, 0)
    }
    drawer.set([shade, surface], { clearProps: 'opacity,transform' })
  })
}

onMounted(() => {
  if (!dialog.value) return
  ctx = $gsap.context(() => {}, dialog.value)
  if (isOpen.value) updateDrawer(true)
})
onUnmounted(() => ctx?.revert())
watch(isOpen, updateDrawer, { flush: 'post' })
</script>

<template>
  <p class="sr-only" role="status">{{ hasChanged ? t('cart.updated', { quantity: t('cart.itemCount', count) }) : '' }}</p>
  <dialog id="lookbook-cart" ref="dialog" class="cart-dialog" aria-labelledby="cart-title" @cancel.prevent="isOpen = false">
    <div ref="backdrop" class="cart-scrim" aria-hidden="true" @click="isOpen = false" />
    <div ref="panel" class="cart-panel">
      <div class="cart-heading">
        <h2 id="cart-title">{{ t('cart.title') }}</h2>
        <button type="button" class="cart-close" :aria-label="t('cart.close')" autofocus @click="isOpen = false">
          <Icon name="lucide:x" aria-hidden="true" />
        </button>
      </div>
      <p v-if="!lines.length" class="cart-empty">{{ t('cart.empty') }}</p>
      <template v-else>
        <ul class="cart-items">
          <li v-for="line in lines" :key="line.piece.id + '/' + line.size" class="cart-row" data-cart-row>
            <div>
              <strong>{{ pieceName(line.piece) }}</strong>
              <p class="cart-line-meta">{{ line.size ? t('cart.rowVariant', { size: line.size, quantity: t('cart.itemCount', line.quantity) }) : t('cart.itemCount', line.quantity) }}</p>
            </div>
            <span class="technical">{{ formatPrice(line.piece.price * line.quantity) }}</span>
            <button type="button" class="cart-close" :aria-label="t('cart.remove', { name: pieceName(line.piece) })" @click="removeOne(line)">
              <Icon name="lucide:minus" aria-hidden="true" />
            </button>
          </li>
        </ul>
        <div class="technical cart-total"><span>{{ t('cart.subtotal') }}</span><span>{{ formatPrice(subtotal) }}</span></div>
        <div class="cart-order">
          <template v-if="whatsappOrderUrl">
            <a :href="whatsappOrderUrl" class="cart-order-link" target="_blank" rel="noopener noreferrer">
              <Icon name="lucide:message-circle" aria-hidden="true" />
              {{ t('cart.continue') }}
            </a>
            <p>{{ t('cart.review') }}</p>
          </template>
          <p v-else>{{ t('cart.unavailable') }}</p>
        </div>
      </template>
    </div>
  </dialog>
</template>
