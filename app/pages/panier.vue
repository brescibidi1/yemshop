<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieceMatchesCategory } from '~/composables/useShopCatalog'
import { storefront } from '~/data/storefront'
import { cartLineKey, isCartVariantAvailable, type CartLine } from '~/composables/useShopCart'

const { t, pieceName } = useShopText()
const { data: publicCategories } = useShopCategories()
const { data: catalog } = await useShopCatalog()
const { lines, count, subtotal, ready, replaceVariant } = useShopCart()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const summary = useTemplateRef<HTMLElement>('summary')
const headerHeight = ref(0)
const summaryHeight = ref(0)
const viewportHeight = ref(0)
const mobile = ref(false)
const summaryBelow = ref(false)
const footerVisible = ref(false)
const showBar = computed(() => mobile.value && summaryBelow.value && !footerVisible.value && lines.value.length > 0)
const editing = shallowRef<CartLine>()
const editOpen = ref(false)
const size = ref('')
const color = ref('')
const variantId = ref('')
const editError = ref(false)
let restoredLineKey: string | undefined
const anchor = ref({ left: 0, top: 0 })
const sticky = computed(() => summaryHeight.value + headerHeight.value + 36 < viewportHeight.value)
const validSelection = computed(() => editing.value && isCartVariantAvailable(editing.value.piece, size.value, color.value, variantId.value || undefined))
const complements: Record<CartLine['piece']['category'], string[]> = {
  sneakers: ['shirts', 'caps', 'bags'], heels: ['bags', 'shirts'], shirts: ['sneakers', 'caps', 'heels'],
  caps: ['shirts', 'sneakers'], bags: ['wallets', 'shirts'], wallets: ['bags'], other: [],
}
const recommendations = computed(() => {
  if (catalog.value?.mode !== 'live' || !lines.value.length) return []
  const included = new Set(lines.value.map(line => line.piece.id))
  const categories = new Set(lines.value.flatMap(line => complements[line.piece.category]))
  return catalog.value.products.filter(piece => publicCategories.value?.some(category => pieceMatchesCategory(piece, category)) && !included.has(piece.id) && categories.has(piece.category) && piece.availability !== 'unavailable').slice(0, 6)
})
let resize: ResizeObserver | undefined
let footer: HTMLElement | null
let visibilityFrame = 0
let context: gsap.Context | undefined
let frame: gsap.core.Tween | undefined

useSeoMeta({ title: () => t('cart.title') + ' — ' + t('brand'), robots: 'noindex, follow' })

function measure() {
  headerHeight.value = document.querySelector('.commerce-header')?.getBoundingClientRect().height ?? 0
  summaryHeight.value = summary.value?.offsetHeight ?? 0
  viewportHeight.value = window.innerHeight
  mobile.value = window.matchMedia('(max-width: 767px)').matches
  scheduleVisibility()
}

function scheduleVisibility() {
  if (visibilityFrame) return
  visibilityFrame = requestAnimationFrame(() => {
    visibilityFrame = 0
    if (!mobile.value || !summary.value) {
      summaryBelow.value = false
      return
    }
    const viewport = window.visualViewport
    const top = viewport?.offsetTop ?? 0
    const bottom = top + (viewport?.height ?? window.innerHeight)
    const footerBounds = footer?.getBoundingClientRect()
    footerVisible.value = Boolean(footerBounds && footerBounds.top < bottom && footerBounds.bottom > top)
    summaryBelow.value = summary.value.getBoundingClientRect().top >= bottom
  })
}

function edit(line: CartLine, trigger: HTMLButtonElement) {
  const bounds = trigger.getBoundingClientRect()
  anchor.value = { left: Math.max(12, Math.min(bounds.left, window.innerWidth - 380)), top: Math.max(12, Math.min(bounds.bottom + 6, window.innerHeight - 405)) }
  size.value = line.size
  color.value = line.color ?? ''
  variantId.value = line.variantId ?? ''
  editing.value = line
  editError.value = false
  restoredLineKey = undefined
  editOpen.value = true
}

function save() {
  if (!editing.value || !validSelection.value) return
  const key = cartLineKey({ ...editing.value, size: size.value, color: color.value, variantId: variantId.value || undefined })
  if (!replaceVariant(editing.value, size.value, color.value, variantId.value || undefined)) { editError.value = true; return }
  restoredLineKey = key
  editOpen.value = false
}

function restoreFocus() {
  const key = restoredLineKey
  restoredLineKey = undefined
  if (!key) return
  const row = [...(root.value?.querySelectorAll<HTMLElement>('[data-line-key]') ?? [])].find(el => el.dataset.lineKey === key)
  row?.querySelector<HTMLElement>('.line-edit')?.focus({ preventScroll:true })
}

function moveBar(el: Element, done: () => void, intoView: boolean) {
  frame?.revert()
  if (el instanceof HTMLElement) el.inert = !intoView
  if (!context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return }
  context.add(() => {
    frame = $gsap.fromTo(el, { yPercent:intoView ? 100 : 0 }, {
      yPercent:intoView ? 0 : 100, duration:.2, ease:'power2.out', onComplete:done, clearProps:'transform',
    })
  })
}

onMounted(() => {
  measure()
  resize = new ResizeObserver(measure)
  const header = document.querySelector('.commerce-header')
  if (header) resize.observe(header)
  window.addEventListener('resize', measure, { passive:true })
  footer = document.querySelector('.commerce-footer')
  if (footer) resize.observe(footer)
  if (root.value) resize.observe(root.value)
  if (summary.value) resize.observe(summary.value)
  window.addEventListener('scroll', scheduleVisibility, { passive:true })
  window.visualViewport?.addEventListener('resize', scheduleVisibility)
  scheduleVisibility()
  if (!root.value || !$gsap) return
  context = $gsap.context(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $gsap.from('[data-cart-intro]', { y:10, opacity:.55, duration:.26, ease:'power2.out', clearProps:'transform,opacity' })
    }
  }, root.value)
})

watch(summary, (next, old) => {
  if (old) resize?.unobserve(old)
  if (next) {
    resize?.observe(next)
    scheduleVisibility()
    context?.add(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      $gsap.from(next, { y:11, opacity:.7, duration:.24, clearProps:'transform,opacity' })
    })
  } else summaryBelow.value = false
}, { flush:'post' })

onUnmounted(() => {
  window.removeEventListener('resize', measure)
  resize?.disconnect()
  window.removeEventListener('scroll', scheduleVisibility)
  window.visualViewport?.removeEventListener('resize', scheduleVisibility)
  cancelAnimationFrame(visibilityFrame)
  context?.revert()
})
</script>

<template>
  <main ref="root" class="street-container cart-page" :style="{ '--cart-header-height': headerHeight + 'px' }">
    <header class="cart-page-intro" data-cart-intro>
      <nav :aria-label="t('shop.breadcrumb')">
        <NuxtLink :to="storefront.home">{{ t('commerce.home') }}</NuxtLink>
        <Icon name="ph:caret-right" aria-hidden="true" />
        <span aria-current="page">{{ t('cart.title') }}</span>
      </nav>
      <div v-if="lines.length" class="cart-page-heading">
        <h1>{{ t('cart.title') }}</h1>
        <p v-if="ready">{{ t('cart.itemCount', count) }}</p>
      </div>
    </header>

    <div v-if="ready" class="cart-page-grid" :data-filled="!!lines.length || undefined">
      <section class="cart-page-items" :aria-label="t('cart.items')">
        <TransitionGroup name="cart-row" tag="ul" class="cart-line-list">
          <CartLineItem v-for="line in lines" :key="cartLineKey(line)" :line="line" :data-line-key="cartLineKey(line)" @edit="edit" />
        </TransitionGroup>
        <Transition name="cart-empty"><CartEmptyState v-if="!lines.length" /></Transition>
        <NuxtLink v-if="lines.length" :to="storefront.collections" class="cart-page-continue"><Icon name="ph:arrow-left" aria-hidden="true" /> {{ t('modern.continueShopping') }}</NuxtLink>
      </section>
      <aside v-if="lines.length" ref="summary" class="cart-page-summary" :data-sticky="sticky || undefined">
        <CartTotals />
      </aside>
    </div>
    <ProductRail v-if="recommendations.length" class="cart-recommendations" :pieces="recommendations" :title="t('cart.recommendations')" />

    <Transition :css="false" @enter="(el, done) => moveBar(el, done, true)" @leave="(el, done) => moveBar(el, done, false)">
      <div v-if="showBar" class="cart-mobile-bar" data-retail-surface="dark">
        <div><span>{{ t('cart.merchandiseTotal') }}</span><StreetPriceDisplay :amount="subtotal" /></div>
        <CartCheckout compact />
      </div>
    </Transition>

    <StreetDialog v-model="editOpen" :title="t('cart.editTitle')" :placement="mobile ? 'bottom' : 'center'" class="cart-variant-editor" @close="restoreFocus" :style="{ '--cart-editor-left': anchor.left + 'px', '--cart-editor-top': anchor.top + 'px' }">
      <div v-if="editing" class="cart-variant-fields">
        <p>{{ pieceName(editing.piece) }}</p>
        <StreetSizeSelector v-if="editing.piece.variants" v-model="variantId" appearance="product" :label="t('publicCatalog.variant')" required :options="editing.piece.variants.map(variant => ({ value: variant.id, label: variant.label, disabled: !variant.available }))" />
        <StreetSizeSelector v-else-if="editing.piece.sizes.length" v-model="size" appearance="product" :label="t(editing.piece.category === 'sneakers' || editing.piece.category === 'heels' ? 'cart.shoeSize' : 'cart.size')" required :options="editing.piece.sizes.map(value => ({ value, disabled: editing?.piece.unavailableSizes?.includes(value) }))" />
        <StreetSizeSelector v-if="!editing.piece.variants && editing.piece.colors?.length" v-model="color" appearance="product" :label="t('cart.color')" required swatches :options="editing.piece.colors.map(value => ({ value, disabled: editing?.piece.unavailableColors?.includes(value) }))" />
        <p v-if="editError" role="alert">{{ t('cart.editError') }}</p>
      </div>
      <template #actions>
        <button type="button" class="cart-save" :disabled="!validSelection" @click="save">{{ t('cart.save') }}</button>
      </template>
    </StreetDialog>
  </main>
</template>

<style scoped>
.cart-page { padding-block:clamp(1rem,4vw,3rem) clamp(2rem,6vw,5rem); font-family:var(--street-font-body); }
.cart-page-intro nav,.cart-page-continue { display:flex; gap:.45rem; align-items:center; font-size:.79rem; color:var(--street-text-muted); }
.cart-page-intro nav { white-space:nowrap; }
.cart-page-intro nav > span[aria-current] { min-width:0; overflow:hidden; text-overflow:ellipsis; }
.cart-page-intro nav > :not([aria-current]) { flex:none; }
.cart-page-intro a:hover,.cart-page-continue:hover { text-decoration:underline; }
.cart-page-heading { display:flex; align-items:baseline; flex-wrap:wrap; gap:.3rem 1rem; margin:.65rem 0 1.1rem; }
.cart-page-heading h1 { position:relative; font:600 clamp(2.5rem,6vw,5rem)/1.07 var(--street-font-display); padding-bottom:.25rem; }
.cart-page-heading h1::after { content:''; position:absolute; bottom:0; inset-inline-start:0; width:2.2rem; height:4px; transform:skewX(-26deg); background:var(--street-accent); }
.cart-page-heading p { font-size:.83rem; color:var(--street-text-muted); }
.cart-page-grid[data-filled] { display:grid; grid-template-columns:minmax(0,1fr) minmax(17rem,26rem); gap:clamp(1.2rem,4.5vw,5rem); }
.cart-page-items { min-width:0; }
.cart-page-continue { min-height:44px; width:max-content; margin-top:.3rem; font-weight:700; }
.cart-page-summary { align-self:start; min-width:0; }
.cart-page-summary[data-sticky] { position:sticky; top:calc(var(--cart-header-height) + 1rem); }
.cart-recommendations { margin-top:clamp(1.8rem,5vw,4rem); }
.cart-mobile-bar { position:fixed; z-index:var(--street-layer-sticky); inset:auto 0 0; padding:.55rem max(var(--street-gutter),env(safe-area-inset-left),env(safe-area-inset-right)) max(.55rem,env(safe-area-inset-bottom)); background:var(--street-page); color:var(--street-text); border-top:1px solid var(--street-border); display:flex; justify-content:space-between; align-items:center; gap:.45rem; }
.cart-mobile-bar > div { display:grid; gap:.13rem; }
.cart-mobile-bar > div > span:first-child { color:var(--street-text-muted); font-size:.65rem; }
.cart-mobile-bar :deep(.cart-checkout) { font-size:.73rem; }

:global(body:has(dialog[open]) .cart-mobile-bar) { visibility:hidden; }
:global(html:has(.cart-variant-editor[open])) { overflow:hidden; }
.cart-variant-fields { display:grid; gap:.7rem; }
.cart-variant-fields > p { font-size:.85rem; font-weight:700; }
.cart-save { min-height:44px; padding:.5rem 1rem; border-radius:.55rem; background:var(--street-action); color:var(--street-on-action); font-weight:750; }
.cart-save:disabled { opacity:.55; }
.cart-variant-editor::backdrop { background:#0c0c0d8c; }
@media (min-width:768px) {
  .cart-variant-editor :deep(.overlay-panel) { position:absolute; left:var(--cart-editor-left); top:var(--cart-editor-top); width:min(22rem,calc(100% - 24px)); max-height:calc(100dvh - var(--cart-editor-top) - 12px); padding:1rem; gap:.6rem; }
  .cart-variant-editor::backdrop { background:#0c0c0d20; }
  .cart-variant-editor :deep(.overlay-heading h2) { font-size:1.48rem; }
}
@media(max-width:767px) {
  .cart-page-grid[data-filled] { grid-template-columns:minmax(0,1fr); gap:1rem; }
  .cart-page-summary[data-sticky] { position:static; }

}
</style>
