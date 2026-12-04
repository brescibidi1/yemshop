<script setup lang="ts">
import type { CartLine } from '~/composables/useShopCart'
import { cartLinePricing, cartLineTotal, cartLineVariant, isCartVariantAvailable } from '~/composables/useShopCart'
import { productDiscount } from '~/utils/shopPricing'
import { storefront } from '~/data/storefront'

const props = defineProps<{ line: CartLine; quick?: boolean }>()
const emit = defineEmits<{ navigate: []; edit: [line: CartLine, trigger: HTMLButtonElement] }>()
const { t, pieceName } = useShopText()
const { add, removeOne, removeLine } = useShopCart()
const { data: categories } = useShopCategories()
const category = computed(() => categories.value?.find(item => props.line.piece.categoryId ? item.id === props.line.piece.categoryId : item.previewKey === props.line.piece.category)?.name)
const unavailable = computed(() => !isCartVariantAvailable(props.line.piece, props.line.size, props.line.color ?? '', props.line.variantId))
const discount = computed(() => productDiscount(cartLinePricing(props.line)))
const name = computed(() => pieceName(props.line.piece))
const destination = computed(() => storefront.products + '/' + props.line.piece.slug)
</script>

<template>
  <li class="cart-line" :data-quick="quick || undefined">
    <NuxtLink :to="destination" class="line-image" :aria-label="name" @click="emit('navigate')">
      <img v-if="line.piece.images[0]" :src="line.piece.images[0]" alt="" width="120" height="120" loading="lazy">
    </NuxtLink>
    <div class="line-details">
      <p v-if="!quick && category" class="line-meta">{{ category }}</p>
      <NuxtLink :to="destination" class="line-title" @click="emit('navigate')">{{ name }}</NuxtLink>
      <p v-if="cartLineVariant(line)" class="line-meta">{{ cartLineVariant(line)?.label }}</p>
      <p v-else-if="line.size || line.color" class="line-meta">{{ [line.size && t('modern.cartSize', { size: line.size }), line.color].filter(Boolean).join(' · ') }}</p>
      <p v-if="unavailable" class="line-unavailable">{{ t('cart.itemUnavailable') }}</p>
      <div class="line-prices" :data-discount="!!discount || undefined">
        <StreetPriceDisplay :amount="cartLinePricing(line).price" />
        <del v-if="discount"><StreetPriceDisplay :amount="discount.previousPrice" /></del>
        <span v-if="!quick && line.quantity > 1" class="line-meta">{{ t('cart.perUnit') }}</span>
      </div>
    </div>
    <div class="line-controls">
        <StreetQuantityStepper class="line-stepper" :model-value="line.quantity" :max="unavailable ? line.quantity : Number.MAX_SAFE_INTEGER" :label="t('modern.cartQuantity', { name })" @step="$event > 0 ? add(line.piece, line.size, 1, line.color, line.variantId) : line.quantity > 1 && removeOne(line)" />
        <button v-if="!quick && (line.piece.variants?.length || line.piece.sizes.length || line.piece.colors?.length)" type="button" class="line-edit" aria-haspopup="dialog" @click="emit('edit', line, $event.currentTarget as HTMLButtonElement)">{{ t('cart.edit') }}</button>
    </div>
    <div class="line-end">
      <StreetIconButton class="line-remove" icon="ph:trash" :label="t('modern.removeLine', { name })" @click="removeLine(line)" />
      <div v-if="!quick && line.quantity > 1" class="line-total"><span>{{ t('cart.lineTotal') }}</span><StreetPriceDisplay :amount="cartLineTotal(line)" /></div>
    </div>
  </li>
</template>

<style scoped>
.cart-line { display:grid; grid-template-columns:clamp(4.25rem,12vw,8rem) minmax(0,1fr) auto; gap:clamp(.55rem,2vw,1.35rem); padding-block:.85rem; border-bottom:1px solid var(--street-border); align-items:start; grid-template-areas:"image details end" "image controls end"; grid-template-rows:auto 1fr; row-gap:.15rem; }
.cart-line[data-quick] { grid-template-columns:clamp(4.25rem,22vw,5.65rem) minmax(0,1fr) auto; column-gap:.65rem; }
.line-image { grid-area:image; display:block; background:var(--street-surface-subtle); border-radius:.55rem; overflow:hidden; aspect-ratio:1; }
.line-image img { width:100%; height:100%; object-fit:cover; }
.line-details { grid-area:details; align-self:start; min-width:0; display:grid; justify-items:start; gap:.2rem; }
.line-title { overflow-wrap:anywhere; font:750 clamp(.88rem,2.5vw,1.08rem)/1.3 var(--street-font-body); }
.line-title:hover,.line-edit:hover { text-decoration:underline; text-underline-offset:.2em; }
.line-meta,.line-unavailable { font-size:.71rem; line-height:1.35; color:var(--street-text-muted); }
.line-unavailable { color:var(--street-error); }
.line-prices { display:flex; flex-wrap:wrap; align-items:baseline; gap:.14rem .45rem; font-size:.85rem; }
.line-prices[data-discount] > .street-price { color:var(--street-accent-ink); }
.line-prices del { color:var(--street-text-muted); font-size:.7rem; }
.line-controls { grid-area:controls; display:flex; flex-wrap:wrap; align-items:center; gap:0 .45rem; margin-inline-start:-.3rem; }
.line-stepper :deep(.street-label) { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
.line-edit { min-height:44px; padding-inline:.25rem; font-size:.73rem; font-weight:700; color:var(--street-text-muted); }
.line-end { grid-area:end; display:grid; justify-items:end; gap:.4rem; }
.cart-line .street-action.line-remove { width:44px; height:44px; min-height:44px; min-width:44px; padding:0; border:0; background:transparent; color:var(--street-text-muted); }
.line-total { display:grid; justify-items:end; gap:.12rem; font-size:.8rem; white-space:nowrap; }
.line-total > span:first-child { font-size:.65rem; color:var(--street-text-muted); }
@media (min-width:1050px) {
  .cart-line:not([data-quick]) {
    grid-template-columns:clamp(6rem,10vw,8rem) minmax(0,1fr) 8rem 9rem;
    grid-template-areas:"image details controls end";
    grid-template-rows:auto;
    align-items:center;
  }
  .cart-line:not([data-quick]) .line-details { align-self:center; }
  .cart-line:not([data-quick]) .line-controls { justify-content:center; margin:0; }
  .cart-line:not([data-quick]) .line-end { grid-template-columns:minmax(0,max-content) 44px; justify-content:end; align-items:center; gap:.5rem; }
  .cart-line:not([data-quick]) .line-remove { grid-column:2; grid-row:1; }
  .cart-line:not([data-quick]) .line-total { grid-column:1; grid-row:1; font-size:.93rem; }
}
@media (max-width:480px) {
  .cart-line:not([data-quick]) { grid-template-columns:clamp(3.8rem,20vw,5.4rem) minmax(0,1fr) 44px; grid-template-areas:"image details end" "image controls controls" ". total total"; grid-template-rows:auto auto auto; }
  .cart-line:not([data-quick]) .line-end { display:contents; }
  .cart-line:not([data-quick]) .line-remove { grid-column:3; grid-row:1; }
  .cart-line:not([data-quick]) .line-total { grid-area:total; padding-top:.2rem; }
}
</style>
