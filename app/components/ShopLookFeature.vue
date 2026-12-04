<script setup lang="ts">
import type { Piece } from '~/data/lookbook'
import type { PublicLook } from '~~/shared/looks'
import { storefront } from '~/data/storefront'

const props = defineProps<{ looks: readonly PublicLook[]; products: readonly Piece[] }>()
const { t, pieceAlt, pieceName, formatPrice } = useShopText()
const selected = ref<string>()
const open = ref(false)
const panel = useId()
const active = computed(() => props.looks.find(look => look.id === selected.value) ?? props.looks[0])
const pieces = computed(() => {
  const map = new Map(props.products.map(piece => [piece.id, piece]))
  return active.value?.productIds.flatMap(id => {
    const piece = map.get(id)
    return piece?.availability !== 'unavailable' && piece ? [piece] : []
  }) ?? []
})
const preview = computed(() => pieces.value.slice(0, 4))
const index = computed(() => active.value ? props.looks.findIndex(look => look.id === active.value?.id) : 0)
function change(delta: number) {
  const next = props.looks[(index.value + delta + props.looks.length) % props.looks.length]
  selected.value = next?.id
}
watch(() => active.value?.id, () => { open.value = false })
</script>

<template>
  <section v-if="active && pieces.length >= 2" id="complete-ton-look" aria-labelledby="shop-look-title">
    <div class="modern-lifestyle" data-retail-surface="dark">
      <div class="modern-lifestyle-copy">
        <h2 id="shop-look-title">{{ t('modern.complete') }}<br><em>{{ t('modern.yourLook') }}</em></h2>
        <div class="shop-look-heading" aria-live="polite">
          <h3>{{ active.name }}</h3>
          <p v-if="active.description">{{ active.description }}</p>
        </div>
        <div class="shop-look-actions">
          <button class="modern-button" type="button" :aria-controls="panel" :aria-expanded="open" @click="open = !open">
            {{ t(open ? 'looks.publicHide' : 'looks.publicPieces') }}
            <Icon :name="open ? 'ph:caret-up' : 'ph:caret-down'" aria-hidden="true" />
          </button>
          <div v-if="looks.length > 1" class="shop-look-nav">
            <button type="button" :aria-label="t('looks.publicPrev')" @click="change(-1)"><Icon name="ph:caret-left" aria-hidden="true" /></button>
            <button type="button" :aria-label="t('looks.publicNext')" @click="change(1)"><Icon name="ph:caret-right" aria-hidden="true" /></button>
          </div>
        </div>
      </div>
      <div class="modern-lifestyle-art shop-look-art" data-lifestyle-art :data-pieces="preview.length">
        <NuxtLink v-for="piece in preview" :key="piece.id" :to="storefront.products + '/' + piece.slug" :aria-label="pieceName(piece)">
          <img v-if="piece.images[0]" :src="piece.images[0]" :alt="pieceAlt(piece)" loading="lazy" decoding="async">
          <span v-else>{{ pieceName(piece) }}</span>
        </NuxtLink>
      </div>
    </div>
    <ul v-show="open" :id="panel" class="shop-look-pieces">
      <li v-for="piece in pieces" :key="piece.id">
        <NuxtLink :to="storefront.products + '/' + piece.slug">
          <span>{{ pieceName(piece) }}</span>
          <strong>{{ piece.fromPrice ? t('publicCatalog.from', { price: formatPrice(piece.price) }) : formatPrice(piece.price) }}</strong>
          <Icon name="ph:arrow-up-right" aria-hidden="true" />
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.shop-look-heading { display:grid; gap:.2rem; }
.shop-look-heading h3 { font:750 clamp(1rem,2vw,1.36rem)/1.2 var(--street-font-body); overflow-wrap:anywhere; }
.shop-look-heading p { overflow-wrap:anywhere; white-space:pre-line; }
.shop-look-actions,.shop-look-nav { display:flex; align-items:center; flex-wrap:wrap; gap:.35rem; }
.shop-look-nav button { display:grid; place-items:center; color:var(--street-text); width:44px; height:44px; border:1px solid var(--street-control-border); border-radius:.55rem; }
.shop-look-nav button:hover { background:var(--street-surface-subtle); }
.shop-look-art { display:grid; height:clamp(16rem,27vw,27rem); grid-template-columns:repeat(2,minmax(0,1fr)); grid-template-rows:minmax(0,1fr); gap:2px; padding-inline-start:8%; background:var(--street-black); }
.shop-look-art:is([data-pieces='3'],[data-pieces='4']) { grid-template-rows:repeat(2,minmax(0,1fr)); }
.shop-look-art[data-pieces='3'] { grid-template-columns:1.35fr 1fr; }
.shop-look-art[data-pieces='3'] a:first-child { grid-row:span 2; }
.shop-look-art a { display:grid; min-width:0; min-height:0; place-items:center; position:relative; overflow:hidden; background:var(--street-surface-subtle); }
.shop-look-art a:focus-visible { z-index:1; outline-offset:-4px; }
.shop-look-art a img { position:static; object-fit:contain; object-position:center; max-height:100%; }
.shop-look-art a span { padding:.5rem; font-weight:700; text-align:center; }
.shop-look-pieces { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin-top:.55rem; gap:.3rem 1rem; }
.shop-look-pieces a { display:grid; grid-template-columns:1fr auto auto; align-items:center; gap:.55rem; border-bottom:1px solid var(--street-border); min-height:44px; padding:.25rem 0; font-size:.84rem; }
.shop-look-pieces a span { min-width:0; overflow-wrap:anywhere; }
.shop-look-pieces a strong { white-space:nowrap; }
.shop-look-pieces a:hover span { text-decoration:underline; }
@media(max-width:760px) {
  .shop-look-art { height:auto; padding-inline-start:0; padding-block-start:3%; }
  .shop-look-pieces { grid-template-columns:1fr; }
}
</style>
