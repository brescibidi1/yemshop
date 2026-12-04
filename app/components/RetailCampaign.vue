<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

const { t, pieceName } = useShopText()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const { data: categories } = useShopCategories()
const { data: catalog } = useShopCatalog()
const featured = computed(() => categories.value?.some(category => category.previewKey === 'sneakers') ? catalog.value?.products.find(piece => piece.category === 'sneakers' && piece.availability !== 'unavailable' && piece.images.length) : undefined)
let context: gsap.Context | undefined

onMounted(() => {
  const section = root.value
  if (!section || !$gsap) return
  context = $gsap.context(() => {
    const media = $gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      $gsap.timeline({ defaults: { ease: 'power3.out', clearProps: 'transform,opacity' } })
        .from('[data-campaign-line]', { yPercent: 85, opacity: .25, duration: .56, stagger: .075 })
        .from('[data-campaign-model]', { x: 28, opacity: .45, duration: .78 }, .1)
        .from('[data-campaign-stroke]', { scaleX: 0, duration: .45 }, .36)
      if (featured.value) $gsap.from('[data-campaign-product]', { y: 18, opacity: .5, duration: .64, delay: .32, clearProps: 'transform,opacity' })
    })
    media.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
      $gsap.to('[data-campaign-depth]', {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true },
      })
    })
    return () => media.revert()
  }, section)
})
onUnmounted(() => context?.revert())
</script>

<template>
  <section ref="root" class="retail-campaign" data-retail-surface="dark" aria-labelledby="retail-campaign-title">
    <div class="street-container retail-campaign-inner">
      <div class="retail-campaign-copy">
        <p class="retail-campaign-kicker">{{ t('sculpturalHero.eyebrow') }}</p>
        <h1 id="retail-campaign-title">
          <span><span data-campaign-line>{{ t('sculpturalHero.titleStart') }}</span></span>
          <span><span data-campaign-line><em>{{ t('sculpturalHero.titleAccent') }}</em> {{ t('sculpturalHero.titleMiddle') }}</span></span>
          <span><span data-campaign-line>{{ t('sculpturalHero.titleEnd') }}</span></span>
        </h1>
        <span class="retail-campaign-stroke" data-campaign-stroke aria-hidden="true" />
        <p class="retail-campaign-description">{{ t('sculpturalHero.description') }}</p>
        <div class="retail-campaign-actions">
          <NuxtLink :to="storefront.collections" class="street-action" data-variant="accent">{{ t('sculpturalHero.primary') }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></NuxtLink>
          <a href="#home-categories" class="retail-campaign-secondary">{{ t('sculpturalHero.secondary') }} <Icon name="ph:arrow-down" aria-hidden="true" /></a>
        </div>
      </div>

      <div class="retail-campaign-scene" aria-hidden="true">
        <span class="retail-campaign-disc" data-campaign-depth />
        <img class="retail-campaign-model" data-campaign-model src="/images/street-objects/homepage/campaign-model.webp" alt="" width="663" height="1120" fetchpriority="high">
      </div>

      <NuxtLink v-if="featured" :to="storefront.products + '/' + featured.slug" class="retail-campaign-product" data-campaign-product :aria-label="t('commerce.viewItem', { name: pieceName(featured) })">
        <img :src="featured.images[0]" alt="" width="512" height="512" decoding="async">
        <span class="retail-campaign-product-info">
          <span>{{ pieceName(featured) }}<StreetPriceDisplay :amount="featured.price" /></span>
          <span class="retail-campaign-product-arrow"><Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></span>
        </span>
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.retail-campaign { background:var(--street-black); color:var(--street-text); overflow:hidden; }
.retail-campaign-inner { position:relative; isolation:isolate; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,16rem); align-items:end; gap:1.5rem; min-height:clamp(32rem,46vw,43rem); padding-block:clamp(2.7rem,6vw,6rem) clamp(2rem,5vw,4rem); }
.retail-campaign-copy { align-self:center; z-index:1; }
.retail-campaign-kicker { display:flex; align-items:center; gap:.65rem; font-weight:650; margin-block-end:1rem; }
.retail-campaign-kicker::before { content:''; width:1.75rem; height:2px; background:var(--street-accent); transform:skewX(-32deg); }
.retail-campaign h1 { font:650 clamp(3rem,6.6vw,7rem)/.99 var(--street-font-display); }
.retail-campaign h1 span { display:block; }
.retail-campaign h1 > span { overflow:hidden; padding-block:.05em; }
.retail-campaign h1 em { color:var(--street-accent); font-style:normal; }
.retail-campaign-stroke { display:block; width:clamp(5rem,12vw,11rem); height:.7rem; margin:.15rem 0 1rem .2rem; border-top:3px solid var(--street-accent); border-radius:75% 60% 0 0; transform-origin:left; rotate:-4deg; }
.retail-campaign-description { max-width:28ch; color:var(--street-text-muted); }
.retail-campaign-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.45rem 1rem; margin-block-start:1.35rem; }
.retail-campaign-actions .street-action,.retail-campaign-secondary { min-height:44px; }
.retail-campaign-secondary { display:inline-flex; gap:.45rem; align-items:center; font-size:.85rem; font-weight:650; }
.retail-campaign-actions .street-action[data-variant=accent] { color:var(--street-black); }
.retail-campaign-secondary:hover { text-decoration:underline; text-underline-offset:.25em; }
.retail-campaign-scene { position:absolute; z-index:-1; inset:0 14% 0 30%; }
.retail-campaign-disc { position:absolute; width:min(94%,31rem); aspect-ratio:1; inset:0 0 0 4%; margin:auto; border-radius:50%; background:var(--street-accent); }
.retail-campaign-disc::after { content:''; position:absolute; inset:9%; border:1px solid #0c0c0d55; border-radius:inherit; }
.retail-campaign-scene::after { content:''; position:absolute; inset:12% 2% auto auto; width:clamp(2.5rem,5vw,4.75rem); height:.5rem; background:repeating-linear-gradient(125deg,transparent 0 7px,var(--street-accent) 7px 10px,transparent 10px 15px); transform:rotate(-11deg); }
.retail-campaign-model { position:absolute; inset:auto 0 0; width:100%; height:98%; object-fit:contain; object-position:center bottom; }
.retail-campaign-product { z-index:1; display:grid; grid-template-columns:1fr; width:100%; max-width:16rem; justify-self:end; background:var(--street-surface); border:1px solid var(--street-border); padding:.4rem; border-radius:1rem; font:650 .95rem/1.3 var(--street-font-body); grid-column:2; }
.retail-campaign-product > img { width:100%; aspect-ratio:1.4; object-fit:cover; border-radius:.65rem; }
.retail-campaign-product-info { display:flex; align-items:center; justify-content:space-between; gap:.55rem; padding:.65rem .25rem .2rem .45rem; }
.retail-campaign-product-info :deep(.street-price) { display:block; margin-top:.2rem; color:var(--street-text); font-size:.85rem; }
.retail-campaign-product-arrow { display:grid; place-items:center; flex:none; width:44px; height:44px; border-radius:.65rem; background:var(--street-accent); color:var(--street-black); }
.retail-campaign-product:hover .retail-campaign-product-arrow { background:var(--street-action-hover); }
@media(max-width:900px) {
  .retail-campaign-inner { grid-template-columns:minmax(0,1fr) minmax(0,10rem); }
  .retail-campaign-scene { inset-inline:36% 10%; }
}
@media(max-width:700px) {
  .retail-campaign-inner { grid-template-columns:minmax(0,1fr); align-items:start; gap:0; min-height:0; padding-block:2rem 1rem; }
  .retail-campaign-copy { z-index:2; }
  .retail-campaign h1 { font-size:clamp(2.5rem,10vw,4rem); }
  .retail-campaign-kicker { font-size:.85rem; margin-block-end:.75rem; }
  .retail-campaign-actions { margin-block-start:.8rem; gap:.2rem .75rem; }
  .retail-campaign-scene { z-index:0; position:relative; inset:auto; height:clamp(15rem,73vw,29rem); margin-block:-.2rem -1rem; }
  .retail-campaign-disc { width:min(80%,24rem); inset:6% 4% 0 0; }
  .retail-campaign-scene::after { inset:10% 4% auto auto; }
  .retail-campaign-model { height:100%; object-position:45% bottom; }
  .retail-campaign-product { grid-column:1; margin-block-start:-2.7rem; width:min(13rem,74%); grid-template-columns:3.2rem minmax(0,1fr); align-items:center; }
  .retail-campaign-product > img { aspect-ratio:1; }
  .retail-campaign-product-info { padding:.2rem .12rem .2rem .45rem; font-size:.75rem; }
  .retail-campaign-product-info :deep(.street-price) { font-size:.72rem; }
 }
</style>
