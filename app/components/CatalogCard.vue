<script setup lang="ts">
import type { gsap } from 'gsap'
import type { Piece } from '~/data/lookbook'
import { storefront } from '~/data/storefront'
import { pieceMatchesCategory } from '~/composables/useShopCatalog'
import { productDiscount } from '~/utils/shopPricing'

const props = defineProps<{ piece: Piece; variant?: 'standard' | 'featured' | 'compact' | 'catalog'; showCart?: boolean }>()
const { t, pieceName, pieceAlt, formatPrice } = useShopText()
const { add, openCart } = useShopCart()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const alternate = useTemplateRef<HTMLElement>('alternate')
let motion: gsap.core.Timeline | undefined
let context: gsap.Context | undefined
const { data: categories } = useShopCategories()
const categoryName = computed(() => categories.value?.find(category => pieceMatchesCategory(props.piece, category))?.name)
const name = computed(() => pieceName(props.piece))
const destination = computed(() => storefront.products + '/' + props.piece.slug)
const requiresChoice = computed(() => props.piece.variants || props.piece.sizes.length || props.piece.colors?.length)
const discount = computed(() => productDiscount(props.piece))
const badge = computed(() => {
  if (props.piece.availability === 'unavailable') return { tone: 'out', label: t('catalogCard.outOfStock') }
  if (discount.value) return { tone: 'sale', label: discount.value.percent < 1 ? t('catalogCard.smallDiscount') : t('catalogCard.discount', { percent: Math.round(discount.value.percent) }) }
  if (props.piece.hasOffer) return { tone: 'sale', label: t('publicCatalog.onOffer') }
  if (props.piece.limitedAvailability) return { tone: 'limited', label: t('catalogCard.limited') }
  if (props.piece.isNew) return { tone: 'new', label: t('catalogCard.new') }
})
const imageFailed = ref(false)
const added = ref(false)
let reset: ReturnType<typeof setTimeout> | undefined

function quickAdd() {
  add(props.piece, '')
  added.value = true
  if (props.showCart) openCart()
  clearTimeout(reset)
  reset = setTimeout(() => { added.value = false }, 1400)
}
onMounted(() => {
  if (!$gsap || !root.value || !alternate.value) return
  context = $gsap.context(() => {
    const media = $gsap.matchMedia()
    media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      motion = $gsap.timeline({ paused: true }).to(alternate.value, { opacity: 1, scale: 1, duration: .32, ease: 'power2.out' })
      return () => { motion = undefined }
    })
    return () => media.revert()
  }, root.value)
})
onUnmounted(() => { clearTimeout(reset); context?.revert() })
</script>

<template>
  <article ref="root" class="catalog-card" :data-catalog="variant === 'catalog' || undefined" @pointerenter="motion?.play()" @pointerleave="motion?.reverse()">
    <div class="catalog-card-media">
      <CatalogCardGallery v-if="variant === 'catalog'" :images="piece.images" :destination="destination" :name="name" :alt="pieceAlt(piece)" />
      <NuxtLink v-else :to="destination" class="catalog-card-image" :aria-label="t('commerce.viewItem', { name })">
        <img v-if="piece.images[0] && !imageFailed" :src="piece.images[0]" :alt="pieceAlt(piece)" loading="lazy" decoding="async" width="512" height="512" @error="imageFailed = true">
        <Icon v-else name="ph:image" :aria-label="t('commerce.imageMissing')" role="img" />
        <img v-if="piece.images[1] && piece.images[1] !== piece.images[0]" ref="alternate" class="catalog-card-alternate" :src="piece.images[1]" alt="" loading="lazy" decoding="async" width="512" height="512" @error="($event.target as HTMLImageElement).hidden = true">
      </NuxtLink>
      <span v-if="badge" class="catalog-card-badge" :data-tone="badge.tone">{{ badge.label }}</span>
    </div>
    <div class="catalog-card-caption">
      <p v-if="categoryName" class="catalog-card-category">{{ categoryName }}</p>
      <NuxtLink :to="destination" class="catalog-card-link"><h3>{{ name }}</h3></NuxtLink>
      <div class="catalog-card-prices" :data-discount="discount ? '' : undefined">
        <del v-if="discount" class="catalog-card-previous">{{ formatPrice(discount.previousPrice) }}</del>
        <span v-if="piece.fromPrice" class="street-price">{{ t('publicCatalog.from', { price: formatPrice(piece.price) }) }}</span>
        <StreetPriceDisplay v-else :amount="piece.price" />
      </div>
      <NuxtLink v-if="requiresChoice || piece.availability === 'unavailable'" class="catalog-card-control catalog-card-view" :to="destination" :aria-label="t('commerce.viewItem', { name })">
        <Icon name="ph:arrow-up-right" aria-hidden="true" />
      </NuxtLink>
      <button v-else class="catalog-card-control" type="button" :data-added="added || undefined" :aria-label="t('product.addLabel', { name })" @click="quickAdd">
        <Icon :name="added ? 'ph:check-bold' : 'ph:shopping-cart-bold'" aria-hidden="true" />
      </button>
    </div>
    <span class="sr-only" role="status">{{ added ? t('commerce.added') : '' }}</span>
  </article>
</template>

<style scoped>
.catalog-card { display:flex; flex-direction:column; min-width:0; color:var(--street-text); }
.catalog-card-media { position:relative; isolation:isolate; }
.catalog-card-image { position:relative; aspect-ratio:1.12; display:grid; place-items:center; overflow:hidden; border-radius:.85rem; background:var(--street-surface-subtle); color:var(--street-text-muted); }
.catalog-card-image img { display:block; width:100%; height:100%; object-fit:cover; }
.catalog-card-image > .iconify { font-size:2rem; }
.catalog-card-image .catalog-card-alternate { position:absolute; inset:0; opacity:0; transform:scale(1.05); background:#f2efec; pointer-events:none; }
.catalog-card-alternate[hidden] { display:none; }
.catalog-card-caption { display:grid; flex:1; grid-template-columns:minmax(0,1fr) auto; grid-template-rows:auto 1fr auto; align-items:end; gap:.18rem .24rem; padding:.7rem .12rem .75rem; border-bottom:1px solid var(--street-border); }
.catalog-card-category,.catalog-card-link { grid-column:1/-1; align-self:start; }
.catalog-card-category { font:600 .72rem/1.3 var(--street-font-body); color:var(--street-text-muted); overflow-wrap:anywhere; }
.catalog-card-caption h3 { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; font:650 clamp(.87rem,1.3vw,1.09rem)/1.35 var(--street-font-body); overflow-wrap:anywhere; }
.catalog-card-prices { grid-column:1; grid-row:3; align-self:end; display:grid; justify-items:start; gap:.12rem; padding-bottom:6px; }
.catalog-card-prices :deep(.street-price) { display:block; font-size:clamp(.81rem,1.25vw,1.08rem); font-weight:780; line-height:1.22; white-space:nowrap; color:var(--street-text); }
.catalog-card-previous { font:600 .72rem/1.15 var(--street-font-body); color:var(--street-text-muted); white-space:nowrap; font-variant-numeric:tabular-nums; }
.catalog-card-prices[data-discount] :deep(.street-price) { color:var(--street-accent-ink); }
.catalog-card-badge { position:absolute; z-index:1; inset:.55rem auto auto .55rem; max-width:calc(100% - 1.1rem); padding:.3rem .47rem; border-radius:.36rem; background:var(--street-black); color:var(--street-cream); font:750 .68rem/1.2 var(--street-font-body); pointer-events:none; }
.catalog-card-badge[data-tone=sale] { background:var(--street-accent); color:var(--street-black); }
.catalog-card-badge[data-tone=new] { background:var(--street-cream); color:var(--street-black); }
.catalog-card-badge[data-tone=limited] { background:var(--street-accent-soft); color:var(--street-accent-ink); }
.catalog-card-link:hover { text-decoration:underline; text-underline-offset:.18em; }
.catalog-card-control { position:relative; isolation:isolate; grid-column:2; grid-row:3; display:grid; place-items:center; width:44px; height:44px; border-radius:.6rem; color:var(--street-black); font-size:19px; transition:color .16s,scale .16s; }
.catalog-card-control::before { content:''; position:absolute; z-index:-1; inset:2px; border-radius:.53rem; background:var(--street-accent); transition:background-color .16s; }
.catalog-card-view::before { background:var(--street-surface-subtle); }
.catalog-card:focus-within .catalog-card-caption,.catalog-card:hover .catalog-card-caption { border-bottom-color:var(--street-accent); }
.catalog-card-control:is(:hover,[data-added])::before { background:var(--street-action-hover); }
.catalog-card-view:hover::before { background:var(--street-accent-soft); }
.catalog-card-control:active { scale:.94; color:white; }
.catalog-card-control:active::before { background:var(--street-action-pressed); }
.catalog-card-control:focus-visible,.catalog-card-image:focus-visible { outline-offset:-3px; }
[data-catalog] .catalog-card-caption { padding:.59rem .65rem .42rem; row-gap:.2rem; background:var(--street-surface); border-bottom:0; border-radius:0 0 .75rem .75rem; }
[data-catalog] [data-added] .iconify { animation:catalog-confirm .22s ease-out; }
@keyframes catalog-confirm { from { opacity:.4; scale:.65; } }
[data-catalog] .catalog-card-view .iconify { transition:translate .16s ease; }
[data-catalog] .catalog-card-view:is(:hover,:focus-visible) .iconify { translate:2px -2px; }
@media(max-width:760px) {
  .catalog-card-control { font-size:17px; }
  .catalog-card-control::before { inset:5px; border-radius:.48rem; }
  .catalog-card-prices :deep(.street-price) { font-size:.78rem; }
  .catalog-card-previous { font-size:.66rem; }
  .catalog-card-badge { inset:.36rem auto auto .36rem; max-width:calc(100% - .72rem); font-size:.62rem; }
}
@media(max-width:420px) { [data-catalog] .catalog-card-caption { padding-inline:.42rem; } }
@media(prefers-reduced-motion:reduce) { [data-catalog] [data-added] .iconify { animation:none; } [data-catalog] .catalog-card-view .iconify { transition:none; translate:none; } }
@media (prefers-reduced-motion:reduce) { .catalog-card-control,.catalog-card-control::before { transition:none; } .catalog-card-control:active { scale:1; } }
</style>
