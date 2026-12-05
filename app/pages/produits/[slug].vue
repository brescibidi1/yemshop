<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieceMatchesCategory } from '~/composables/useShopCatalog'
import { storefront } from '~/data/storefront'
import { sizeGuideSections } from '~/composables/useShopSizeGuide'
import { categoryHref } from '~~/shared/category'

definePageMeta({ key: route => route.path })

const route = useRoute()
const { origin } = useRequestURL()
const { t, pieceName, pieceDescription, pieceAlt, formatPrice } = useShopText()
const { data: catalog, error: catalogError, refresh: refreshCatalog } = await useShopCatalog()
const match = computed(() => catalog.value?.products.find(item => item.slug === route.params.slug))
if (!match.value && import.meta.client) await refreshCatalog()
const initial = match.value
if (!initial) throw createError({ statusCode: catalogError.value ? 503 : 404, message: t(catalogError.value ? 'publicCategories.unavailable' : 'publicCategories.missingProduct'), fatal: true })
const piece = computed(() => match.value ?? initial)
watch(match, value => {
  if (!value && !catalogError.value) void navigateTo(storefront.collections, { replace: true })
})
const { data: categories, error: categoryError, refresh: refreshCategories } = await useShopCategories()
const category = computed(() => categories.value?.find(entry => pieceMatchesCategory(piece.value, entry)))
if (!category.value && import.meta.client) await refreshCategories()
if (!category.value) throw createError({ statusCode: categoryError.value ? 503 : 404, message: t(categoryError.value ? 'publicCategories.unavailable' : 'publicCategories.missingProduct'), fatal: true })
watch(category, (value, previous) => {
  if (!value && previous && !categoryError.value) void navigateTo(storefront.collections, { replace: true })
})
const hasDetails = computed(() => Object.entries(piece.value.details ?? {}).some(([section, content]) => section !== 'delivery' && Boolean(content?.length)))
const description = computed(() => pieceDescription(piece.value) || undefined)
const name = computed(() => pieceName(piece.value))
const guideSection = computed(() => sizeGuideSections.find(section => section === piece.value.category))
const canonical = origin + storefront.products + '/' + piece.value.slug
const complements = {
  sneakers: ['shirts', 'caps', 'bags'],
  heels: ['bags', 'shirts'],
  shirts: ['sneakers', 'caps', 'heels'],
  caps: ['shirts', 'sneakers'],
  bags: ['wallets', 'shirts'],
  wallets: ['bags'],
  other: [],
}
const related = computed(() => {
  const family = piece.value.categoryId ?? piece.value.category
  const sameFamily = (entry: NonNullable<typeof initial>) => (entry.categoryId ?? entry.category) === family
  return (catalog.value?.products ?? []).filter(entry => entry.id !== piece.value.id
    && categories.value?.some(category => pieceMatchesCategory(entry, category))
    && (sameFamily(entry) || complements[piece.value.category].includes(entry.category)))
    .sort((a, b) => Number(sameFamily(b)) - Number(sameFamily(a)))
    .slice(0, 4)
})
const size = ref('')
const color = ref('')
const variantId = ref('')
const selectedVariant = computed(() => piece.value.variants?.find(variant => variant.id === variantId.value))
const variantOptions = computed(() => piece.value.variants?.map(variant => ({ value: variant.id, label: variant.label, disabled: !variant.available })))
const pricing = computed(() => selectedVariant.value ?? piece.value)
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
const directCheckout = useDirectCheckout()
const store = useStorefrontSettings()
const unavailable = computed(() => !match.value || piece.value.availability === 'unavailable')
const sizeOptions = computed(() => piece.value.variants ? [] : piece.value.sizes.map(value => ({ value, disabled: piece.value.unavailableSizes?.includes(value) })))
const colorOptions = computed(() => piece.value.variants ? [] : (piece.value.colors ?? []).map(value => ({ value, disabled: piece.value.unavailableColors?.includes(value) })))
let context: gsap.Context | undefined
let observer: IntersectionObserver | undefined
let feedbackTimer: ReturnType<typeof setTimeout> | undefined
onMounted(() => {
  if ($gsap && root.value) context = $gsap.context(() => {}, root.value)
  if (primary.value && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === primary.value) sticky.value = entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 0)
        else footerVisible.value = entry.isIntersecting
      }
    }, { rootMargin: '-62px 0px 0px' })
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
  title: () => name.value + ' — SneakLab', description, ogTitle: name, ogDescription: description,
  ogImage: () => piece.value.images[0] ? new URL(piece.value.images[0], origin).href : undefined,
})
useHead({ link: [{ rel: 'canonical', href: canonical }] })

function validateSelection() {
  if (unavailable.value) return false
  missing.value = variantOptions.value && !selectedVariant.value?.available ? 'variant'
    : sizeOptions.value.length && !sizeOptions.value.some(option => option.value === size.value && !option.disabled) ? 'size'
      : colorOptions.value.length && !colorOptions.value.some(option => option.value === color.value && !option.disabled) ? 'color' : ''
  if (!missing.value) return true
  root.value?.querySelector<HTMLElement>(`[data-variant="${missing.value}"] input:enabled`)?.focus()
  return false
}

function orderDirect() {
  if (!store.value?.acceptingOrders || !validateSelection()) return
  directCheckout.value = { piece: piece.value, size: size.value, color: color.value, quantity: quantity.value, variantId: variantId.value || undefined }
  return navigateTo({ path: storefront.checkout, query: { mode:'produit' } })
}

async function order() {
  if (!validateSelection()) return
  add(piece.value, size.value, quantity.value, color.value, variantId.value || undefined)
  feedback.value = true
  clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => { feedback.value = false }, 2400)
  await nextTick()
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && notice.value) {
    context?.add(() => $gsap.fromTo(notice.value, { y: 5, opacity: .6 }, { y: 0, opacity: 1, duration: .22, overwrite: 'auto' }))
  }
}
watch([size, color, variantId], () => { missing.value = '' })
</script>

<template>
  <main ref="root" class="street-container product-page">
    <nav class="product-crumb" :aria-label="t('shop.breadcrumb')">
      <NuxtLink to="/">{{ t('commerce.home') }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <NuxtLink :to="storefront.collections">{{ t('footer.collections') }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <NuxtLink v-if="category" :to="categoryHref(category)">{{ category.name }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <span aria-current="page">{{ name }}</span>
    </nav>

    <div class="product-layout">
      <ProductGallery :key="piece.id" :images="piece.images" :presentation="piece.imagePresentation" :name="name" :alt="pieceAlt(piece)" />
      <div class="product-details">
        <div class="product-identification">
          <div class="product-identity-row">
            <NuxtLink :to="category ? categoryHref(category) : storefront.collections" class="product-category">{{ category?.name }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></NuxtLink>
            <span v-if="piece.reference" class="product-reference">{{ t('publicCatalog.reference', { reference: piece.reference }) }}</span>
          </div>
          <h1>{{ name }}</h1>
          <div class="product-price-row">
            <div class="product-prices">
              <span v-if="piece.fromPrice && !selectedVariant" class="product-price">{{ t('publicCatalog.from', { price: formatPrice(pricing.price) }) }}</span>
              <StreetPriceDisplay v-else :amount="pricing.price" class="product-price" />
              <del v-if="pricing.previousPrice !== undefined">{{ formatPrice(pricing.previousPrice) }}</del>
            </div>
            <StreetAvailabilityIndicator v-if="piece.availability" :state="piece.availability" />
            <span v-else class="product-availability"><Icon name="ph:info" aria-hidden="true" />{{ t('productInformation.availability') }}</span>
          </div>
          <p v-if="description" class="product-description">{{ description }}</p>
          <p v-if="piece.displayColor && !colorOptions.length" class="product-descriptive-color">{{ t('commerce.color') }} <span>{{ piece.displayColor }}</span></p>
        </div>

        <form class="product-options" @submit.prevent="order">
          <div v-if="variantOptions" data-variant="variant">
            <StreetSizeSelector v-model="variantId" appearance="product" :options="variantOptions" :label="t('publicCatalog.variant')" :disabled="unavailable" :error="missing === 'variant' ? t('publicCatalog.chooseVariant') : undefined">
              <template v-if="guideSection" #label-action>
                <SizeGuideLink :section="guideSection" :product="name" class="product-size-guide"><Icon name="ph:ruler" aria-hidden="true" />{{ t('footer.sizing') }}</SizeGuideLink>
              </template>
            </StreetSizeSelector>
          </div>
          <div v-else-if="sizeOptions.length" data-variant="size">
            <StreetSizeSelector v-model="size" appearance="product" :options="sizeOptions" :label="t(piece.category === 'shirts' ? 'product.size' : 'product.shoeSize')" :disabled="unavailable" :error="missing === 'size' ? t('shop.chooseSize') : undefined">
              <template v-if="guideSection" #label-action>
                <SizeGuideLink :section="guideSection" :product="name" class="product-size-guide"><Icon name="ph:ruler" aria-hidden="true" />{{ t('footer.sizing') }}</SizeGuideLink>
              </template>
            </StreetSizeSelector>
          </div>
          <SizeGuideLink v-if="guideSection && !variantOptions && !sizeOptions.length" :section="guideSection" :product="name" class="product-size-guide"><Icon name="ph:ruler" aria-hidden="true" />{{ t('footer.sizing') }}</SizeGuideLink>
          <div v-if="colorOptions.length" data-variant="color">
            <StreetSizeSelector v-model="color" appearance="product" swatches :options="colorOptions" :label="t('commerce.color')" :disabled="unavailable" :error="missing === 'color' ? t('commerce.chooseColor') : undefined" />
          </div>
          <div class="product-purchase-row">
            <StreetQuantityStepper v-model="quantity" :label="t('foundation.fields.quantity')" :disabled="unavailable" />
            <div ref="primary" class="product-primary">
              <StreetButton type="submit" variant="accent" :icon="feedback ? 'ph:check-bold' : 'ph:shopping-bag-bold'" :disabled="unavailable">{{ t('shop.addToCart') }}</StreetButton>
            </div>
          </div>
          <button v-if="store?.acceptingOrders" type="button" class="product-whatsapp" :disabled="unavailable" @click="orderDirect">
            <Icon name="ph:arrow-right-bold" aria-hidden="true" /> {{ t('checkout.direct') }}
          </button>
          <div class="product-feedback" role="status">
            <div v-if="feedback" ref="notice">{{ t('commerce.added') }} <StreetButton type="button" size="small" variant="quiet" @click="openCart">{{ t('commerce.viewCart') }}</StreetButton></div>
          </div>
        </form>
        <details v-if="!hasDetails" class="product-delivery">
          <summary>{{ t('footer.shipping') }}<Icon name="ph:caret-down-bold" aria-hidden="true" /></summary>
          <p v-for="paragraph in piece.details?.delivery?.length ? piece.details.delivery : [t('shop.confirmation')]" :key="paragraph">{{ paragraph }}</p>
          <StreetTextLink :to="storefront.shipping">{{ t('productInformation.deliveryLink') }}</StreetTextLink>
        </details>
      </div>
    </div>

    <ProductInformation v-if="hasDetails" :details="piece.details" />

    <ProductRail v-if="related.length" :pieces="related" :title="t('shop.related')" class="product-related" />
    <StreetTextLink v-else :to="category ? categoryHref(category) : storefront.collections" class="shop-return">{{ t('shop.backCategory') }}</StreetTextLink>

    <Transition name="product-sticky">
      <div v-if="sticky && !footerVisible && !unavailable" class="product-bottom">
        <span v-if="piece.fromPrice && !selectedVariant">{{ t('publicCatalog.from', { price: formatPrice(pricing.price) }) }}</span>
        <StreetPriceDisplay v-else :amount="pricing.price" />
        <StreetButton type="button" variant="accent" icon="ph:shopping-bag" @click="order">{{ t('shop.addToCart') }}</StreetButton>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
:global(.shop-shell:has(.product-page)) { background:var(--street-cream); }
.product-page { padding-block:clamp(.8rem,1.7vw,1.45rem) clamp(1.9rem,4vw,3.6rem); }
.product-crumb { display:flex; flex-wrap:nowrap; align-items:center; overflow:clip; white-space:nowrap; gap:.3rem .52rem; margin-bottom:clamp(.9rem,2.05vw,1.55rem); color:var(--street-text-muted); font-size:.76rem; }
.product-crumb > * { flex:none; }
.product-crumb a:focus-visible { outline-offset:-1px; }
.product-crumb [aria-current] { flex:0 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; }
.product-crumb .iconify { font-size:.66rem; }
.product-crumb a:hover { text-decoration:underline; text-underline-offset:.2em; }
.product-layout { display:grid; grid-template-columns:minmax(0,1.4fr) minmax(0,1fr); align-items:start; gap:clamp(1.3rem,3.8vw,3.9rem); }
.product-details { min-width:0; }
.product-identification { margin-bottom:.9rem; }
.product-identity-row { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:.25rem .65rem; }
.product-category { display:inline-flex; align-items:center; gap:.38rem; min-height:32px; color:var(--street-accent-ink); font:800 .8rem/1.2 var(--street-font-body); }
.product-category::before { content:''; width:1.5rem; height:2px; background:var(--street-accent); transform:skewX(-26deg); }
.product-category:hover { text-decoration:underline; text-underline-offset:.2em; }
.product-reference { max-width:100%; overflow-wrap:anywhere; color:var(--street-text-muted); font:650 .75rem/1.25 var(--street-font-body); }
.product-details h1 { font:600 clamp(1.9rem,3.65vw,3.7rem)/1.02 var(--street-font-display); margin:.35rem 0 .63rem; overflow-wrap:anywhere; text-wrap:balance; }
.product-price-row { display:flex; flex-wrap:wrap; align-items:center; gap:.35rem .7rem; }
.product-prices { display:flex; align-items:baseline; flex-wrap:wrap; gap:.22rem .65rem; }
.product-prices del,.product-price { white-space:nowrap; font-variant-numeric:tabular-nums; }
.product-prices del { color:var(--street-text-muted); font-size:.85rem; }
.product-price { font:800 clamp(1.4rem,2.35vw,2.12rem)/1.12 var(--street-font-body); }
.product-availability { display:inline-flex; align-items:center; gap:.35rem; color:var(--street-text-muted); font:550 .75rem/1.25 var(--street-font-body); }
.product-descriptive-color { margin-top:.55rem; color:var(--street-text); font:750 .82rem/1.3 var(--street-font-body); }
.product-descriptive-color span { margin-inline-start:.36rem; color:var(--street-text-muted); font-weight:550; }
.product-description { max-width:49ch; margin-top:.7rem; color:var(--street-text-muted); font-size:.93rem; line-height:1.58; white-space:pre-line; overflow-wrap:anywhere; }
.product-options { display:grid; gap:.82rem; padding-block:.72rem 0; border-top:1px solid var(--street-border); }
.product-options [data-variant] { min-width:0; }
.product-size-guide { display:inline-flex; align-items:center; gap:.35rem; min-height:44px; color:var(--street-text-muted); font:650 .76rem/1.25 var(--street-font-body); text-transform:none; letter-spacing:normal; }
.product-size-guide:hover { color:var(--street-accent-ink); text-decoration:underline; text-underline-offset:.2em; }
.product-size-guide .iconify { font-size:.96rem; }
.product-purchase-row { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:end; gap:.48rem .65rem; }
.product-primary { min-width:0; }
.product-primary :deep(.street-action),.product-whatsapp { display:flex; align-items:center; justify-content:center; gap:.48rem; width:100%; min-height:50px; padding:.45rem .62rem; border:0; border-radius:12px; font:750 .84rem/1.25 var(--street-font-body); }
.product-primary :deep(.street-action:enabled),.product-bottom :deep(button) { color:var(--street-black); }
.product-whatsapp { background:var(--street-surface-subtle); color:var(--street-text); transition:background-color .16s ease,scale .16s ease; }
.product-whatsapp:not(:disabled):hover { background:var(--street-action-quiet-hover); }
.product-whatsapp:not(:disabled):active { background:var(--street-sand); scale:.985; }
.product-whatsapp:focus-visible { outline:2px solid var(--street-focus); outline-offset:2px; }
.product-whatsapp:disabled { color:var(--street-text-muted); }
.product-delivery { margin-top:.95rem; border-block:1px solid var(--street-border); }
.product-delivery summary { min-height:47px; display:flex; align-items:center; justify-content:space-between; gap:.55rem; list-style:none; cursor:pointer; font:750 .86rem/1.25 var(--street-font-body); }
.product-delivery summary::-webkit-details-marker { display:none; }
.product-delivery[open] summary .iconify { rotate:180deg; }
.product-delivery p { color:var(--street-text-muted); font-size:.87rem; }
.product-delivery p + p { margin-top:.5rem; }
.product-delivery a { display:inline-flex; align-items:center; min-height:44px; }
.product-feedback:empty { display:none; }
.product-feedback > div { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; padding:.3rem .65rem; background:var(--street-surface-subtle); border-radius:.55rem; color:var(--street-text); font-size:.82rem; }
.product-related { margin-top:clamp(1.6rem,3.5vw,3.1rem); padding-top:clamp(.9rem,2vw,1.65rem); border-top:1px solid var(--street-border); }
.product-bottom { display:none; }
@media(max-width:920px) and (min-width:761px) { .product-purchase-row { grid-template-columns:minmax(0,1fr); } }
@media(max-width:760px) {
  .product-page { padding-bottom:2.5rem; }
  .product-layout { grid-template-columns:minmax(0,1fr); gap:.75rem; }
  .product-purchase-row { grid-template-columns:minmax(0,1fr); }
  .product-crumb { gap:.35rem; }
  .product-details h1 { font-size:clamp(1.75rem,7vw,2.7rem); }
  .product-bottom { position:fixed; z-index:var(--street-layer-sticky); bottom:0; inset-inline:0; display:flex; justify-content:space-between; align-items:center; gap:.45rem; padding:.55rem max(.8rem,env(safe-area-inset-right)) calc(.55rem + env(safe-area-inset-bottom)) max(.8rem,env(safe-area-inset-left)); background:var(--street-cream); border-top:1px solid var(--street-border); }
  .product-sticky-enter-active,.product-sticky-leave-active { transition:transform .18s ease; }
  .product-sticky-enter-from,.product-sticky-leave-to { transform:translateY(100%); }
  :global(html:has(dialog[open])) .product-bottom { visibility:hidden; }
}
@media(prefers-reduced-motion:reduce) { .product-sticky-enter-active,.product-sticky-leave-active,.product-whatsapp { transition:none; } .product-whatsapp:not(:disabled):active { scale:1; } }
</style>
