<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieces } from '~/data/lookbook'
import { shopCategories, storefront } from '~/data/storefront'

definePageMeta({ key: route => route.path, validate: route => pieces.some(piece => piece.slug === route.params.slug) })

const route = useRoute()
const { origin } = useRequestURL()
const { t, pieceName, formatPrice } = useShopText()
const piece = pieces.find(entry => entry.slug === route.params.slug)!
const category = shopCategories.find(entry => entry.id === piece.category)!
const description = t(`pieces.${piece.id}.description`)
const name = pieceName(piece)
const canonical = origin + storefront.products + '/' + piece.slug
const complements = {
  sneakers: ['shirts', 'caps', 'bags'],
  heels: ['bags', 'shirts'],
  shirts: ['sneakers', 'caps', 'heels'],
  caps: ['shirts', 'sneakers'],
  bags: ['wallets', 'shirts'],
  wallets: ['bags'],
}
const related = pieces.filter(entry => entry.id !== piece.id &&
    (entry.category === piece.category || complements[piece.category].includes(entry.category)))
  .sort((a, b) => Number(b.category === piece.category) - Number(a.category === piece.category))
  .slice(0, 4)
const size = ref('')
const color = ref('')
const quantity = ref(1)
const missing = ref('')
const feedback = ref(false)
const sticky = ref(false)
const footerVisible = ref(false)
const root = useTemplateRef<HTMLElement>('root')
const primary = useTemplateRef<HTMLElement>('primary')
const notice = useTemplateRef<HTMLElement>('notice')
const { add, openCart } = useShopCart()
const { $gsap } = useNuxtApp()
const makeWhatsAppOrder = useWhatsAppOrder()
const unavailable = piece.availability === 'unavailable'
const sizeOptions = piece.sizes.map(value => ({ value, disabled: piece.unavailableSizes?.includes(value) }))
const colorOptions = (piece.colors ?? []).map(value => ({ value, disabled: piece.unavailableColors?.includes(value) }))
const variant = computed(() => [size.value, color.value].filter(Boolean).join(' / '))
const orderUrl = computed(() => unavailable ? '' : makeWhatsAppOrder([
  t('whatsapp.greeting', { shop: t('brand') }),
  t('commerce.orderProduct', { name, reference: piece.reference }),
  ...(variant.value ? [t('commerce.orderVariant', { variant: variant.value })] : []),
  t('commerce.orderQuantity', { quantity: quantity.value }),
  t('commerce.orderPrice', { price: formatPrice(piece.price * quantity.value) }),
  canonical,
  t('whatsapp.question'),
]))

let context: gsap.Context | undefined
let observer: IntersectionObserver | undefined
let feedbackTimer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  if ($gsap && root.value) context = $gsap.context(() => {}, root.value)
  if (primary.value && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === primary.value) sticky.value = !entry.isIntersecting
        else footerVisible.value = entry.isIntersecting
      }
    })
    observer.observe(primary.value)
    const footer = document.querySelector('.commerce-footer')
    if (footer) observer.observe(footer)
  }
})
onUnmounted(() => {
  clearTimeout(feedbackTimer)
  observer?.disconnect()
  context?.revert()
})

useSeoMeta({
  title: name + ' — YEM/SHOP', description, ogTitle: name, ogDescription: description,
  ogImage: piece.images[0] ? new URL(piece.images[0], origin).href : undefined,
  robots: import.meta.dev ? 'noindex, nofollow' : undefined,
})
useHead({ link: [{ rel: 'canonical', href: canonical }] })

function validateSelection() {
  if (unavailable) return false
  missing.value = sizeOptions.length && !sizeOptions.some(option => option.value === size.value && !option.disabled) ? 'size'
    : colorOptions.length && !colorOptions.some(option => option.value === color.value && !option.disabled) ? 'color' : ''
  if (!missing.value) return true
  root.value?.querySelector<HTMLElement>(`[data-variant="${missing.value}"] input:enabled`)?.focus()
  return false
}

async function order() {
  if (!validateSelection()) return
  add(piece, size.value, quantity.value, color.value)
  feedback.value = true
  clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => { feedback.value = false }, 2400)
  await nextTick()
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && notice.value) {
    context?.add(() => $gsap.fromTo(notice.value, { y: 5, opacity: .6 }, { y: 0, opacity: 1, duration: .22, overwrite: 'auto' }))
  }
}
watch([size, color], () => { missing.value = '' })
</script>

<template>
  <main ref="root" class="street-container product-page">
    <nav class="product-crumb" :aria-label="t('shop.breadcrumb')">
      <NuxtLink to="/">{{ t('commerce.home') }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <NuxtLink :to="storefront.collections">{{ t('footer.collections') }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <NuxtLink :to="category.path">{{ t(category.label) }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <span aria-current="page">{{ name }}</span>
    </nav>

    <div class="product-layout">
      <ProductGallery :key="piece.id" :images="piece.images" :name="name" :alt="t(`pieces.${piece.id}.imageAlt`)" />
      <div class="product-details">
        <NuxtLink :to="category.path" class="product-category">{{ t(category.label) }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></NuxtLink>
        <h1>{{ name }}</h1>
        <StreetPriceDisplay :amount="piece.price" class="product-price" />
        <p class="product-reference">{{ piece.reference }}</p>
        <p class="product-description">{{ description }}</p>
        <StreetAvailabilityIndicator :state="piece.availability ?? 'confirm'" />

        <form class="product-options" @submit.prevent="order">
          <div v-if="sizeOptions.length" data-variant="size">
            <StreetSizeSelector v-model="size" :options="sizeOptions" :label="t(piece.category === 'shirts' ? 'product.size' : 'product.shoeSize')" :disabled="unavailable" :error="missing === 'size' ? t('shop.chooseSize') : undefined" />
            <StreetTextLink :to="storefront.sizing" class="product-size-guide">{{ t('footer.sizing') }}</StreetTextLink>
          </div>
          <div v-if="colorOptions.length" data-variant="color">
            <StreetSizeSelector v-model="color" swatches :options="colorOptions" :label="t('commerce.color')" :disabled="unavailable" :error="missing === 'color' ? t('commerce.chooseColor') : undefined" />
          </div>
          <StreetQuantityStepper v-model="quantity" :label="t('foundation.fields.quantity')" :disabled="unavailable" />
          <div ref="primary" class="product-primary">
            <StreetButton type="submit" icon="ph:shopping-bag" :disabled="unavailable">{{ t('shop.addToCart') }}</StreetButton>
          </div>
          <a v-if="orderUrl" :href="orderUrl" class="product-whatsapp" target="_blank" rel="noopener noreferrer" @click="!validateSelection() && $event.preventDefault()">
            <WhatsAppLogo /> {{ t('commerce.orderWhatsApp') }}
          </a>
          <button v-else type="button" class="product-whatsapp" disabled><WhatsAppLogo /> {{ t('commerce.orderWhatsApp') }}</button>
          <div class="product-feedback" role="status">
            <div v-if="feedback" ref="notice">{{ t('commerce.added') }} <StreetButton type="button" size="small" variant="quiet" @click="openCart">{{ t('commerce.viewCart') }}</StreetButton></div>
          </div>
        </form>

        <details class="product-info">
          <summary>{{ t('footer.shipping') }}<Icon name="ph:plus" aria-hidden="true" /></summary>
          <p>{{ t('shop.confirmation') }}</p>
          <StreetTextLink :to="storefront.shipping">{{ t('footer.shipping') }}</StreetTextLink>
        </details>
      </div>
    </div>

    <section v-if="related.length" class="product-related">
      <h2>{{ t('shop.related') }}</h2>
      <div><CatalogCard v-for="entry in related" :key="entry.id" :piece="entry" /></div>
    </section>
    <StreetTextLink v-else :to="category.path" class="shop-return">{{ t('shop.backCategory') }}</StreetTextLink>

    <Transition name="product-sticky">
      <div v-if="sticky && !footerVisible && !unavailable" class="product-bottom">
        <StreetPriceDisplay :amount="piece.price" />
        <StreetButton type="button" icon="ph:shopping-bag" @click="order">{{ t('shop.addToCart') }}</StreetButton>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
:global(.shop-shell:has(.product-page)) { background:white; }
.product-page { padding-block:1.3rem clamp(3rem,7vw,6rem); }
.product-crumb { display:flex; flex-wrap:wrap; gap:.42rem; align-items:center; margin-bottom:1.2rem; color:var(--street-text-muted); font-size:.83rem; }
.product-crumb a:hover { text-decoration:underline; }
.product-layout { display:grid; grid-template-columns:minmax(0,1.18fr) minmax(0,.82fr); gap:clamp(1.4rem,5.5vw,5rem); }
.product-details { min-width:0; }
.product-category { display:inline-flex; min-height:32px; align-items:center; gap:.35rem; color:var(--street-accent-ink); font-size:.86rem; font-weight:740; }
.product-details h1 { font:650 clamp(2.25rem,5vw,4.65rem)/1.1 var(--street-font-body); letter-spacing:normal; margin:.35rem 0 1rem; overflow-wrap:anywhere; }
.product-price { font-size:clamp(1.42rem,2.5vw,2rem); }
.product-reference { color:var(--street-text-muted); font-size:.77rem; margin-top:.35rem; }
.product-description { max-width:50ch; margin:1.1rem 0 .8rem; line-height:1.6; }
.product-options { display:grid; gap:1rem; margin-top:1rem; padding-top:1rem; border-top:1px solid #ded6d1; }
.product-size-guide { display:inline-flex; align-items:center; min-height:44px; font-size:.85rem; }
.product-primary button,.product-whatsapp { width:100%; min-height:48px; }
.product-whatsapp { display:flex; align-items:center; justify-content:center; gap:.55rem; padding:.5rem; border:1px solid #d9d1cc; border-radius:8px; font-size:.88rem; font-weight:680; }
.product-whatsapp:not(:disabled):hover { background:#f5f5f5; }
.product-whatsapp:disabled { color:var(--street-text-muted); }
.product-feedback { font-size:.86rem; }
.product-feedback > div { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; padding:.3rem .65rem; background:#f4f6f2; border-radius:8px; }
.product-info { margin-top:.75rem; border-block:1px solid #eaeaea; }
.product-info summary { min-height:48px; display:flex; align-items:center; justify-content:space-between; cursor:pointer; font-weight:690; list-style:none; }
.product-info summary::-webkit-details-marker { display:none; }
.product-info[open] summary .iconify { rotate:45deg; }
.product-info p { margin-bottom:.65rem; }
.product-info a { display:inline-block; padding-bottom:.8rem; }
.product-related { margin-top:clamp(2.6rem,6vw,5rem); }
.product-related h2 { font:600 clamp(1.55rem,3vw,2.55rem)/1.13 var(--street-font-display); letter-spacing:normal; margin-bottom:1rem; }
.product-related > div { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:clamp(.6rem,1.7vw,1.35rem); }
.product-bottom { display:none; }
@media(max-width:760px) {
  .product-page { padding-bottom:6rem; }
  .product-layout { grid-template-columns:1fr; }
  .product-related > div { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .product-bottom { position:fixed; z-index:var(--street-layer-sticky); bottom:0; inset-inline:0; display:flex; justify-content:space-between; align-items:center; gap:.45rem; padding:.55rem max(.8rem,env(safe-area-inset-right)) calc(.55rem + env(safe-area-inset-bottom)) max(.8rem,env(safe-area-inset-left)); background:white; border-top:1px solid #eaeaea; }
  .product-sticky-enter-active,.product-sticky-leave-active { transition:transform .18s ease; }
  .product-sticky-enter-from,.product-sticky-leave-to { transform:translateY(100%); }
  :global(html:has(dialog[open])) .product-bottom { visibility:hidden; }
}
@media(prefers-reduced-motion:reduce) { .product-sticky-enter-active,.product-sticky-leave-active { transition:none; } }
</style>
