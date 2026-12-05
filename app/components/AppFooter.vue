<script setup lang="ts">
import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'

const { t, locale } = useI18n()
const whatsapp = useShopWhatsApp()
const store = useStorefrontSettings()
const { data: categories } = useShopCategories()
const country = computed(() => {
  const code = store.value?.countryCode
  return code ? new Intl.DisplayNames([locale.value], { type: 'region', fallback: 'none' }).of(code) : undefined
})
const legalLinks = [
  { path: storefront.terms, label: 'modern.footerTerms' },
  { path: storefront.privacy, label: 'footer.privacy' },
  { path: storefront.legal, label: 'institutional.mentions-legales.title' },
  { path: storefront.cookies + '#preferences', label: 'modern.cookiePreferences' },
]
const year = new Date().getUTCFullYear()
</script>

<template>
  <footer class="commerce-footer shop-end" data-retail-surface="dark">
    <div class="street-container">
      <div class="shop-end-grid">
        <div class="shop-end-brand">
          <NuxtLink to="/" class="shop-wordmark"><img src="/images/sneaklab-logo.webp" :alt="t('brand')" width="1086" height="362" loading="lazy"></NuxtLink>
          <p>{{ t('sculpturalHero.description') }}</p>
          <p v-if="country" class="shop-end-location"><Icon name="ph:map-pin" aria-hidden="true" />{{ country }}</p>
          <ShopSocialLinks hide-heading />
        </div>

        <nav class="shop-end-group shop-end-explore" :aria-label="t('modern.footerExplore')">
          <h2>{{ t('modern.footerExplore') }}</h2>
          <ul>
            <li><NuxtLink :to="storefront.collections">{{ t('navigation.allPieces') }}</NuxtLink></li>
            <li v-for="category in categories" :key="category.id"><NuxtLink :to="categoryHref(category)">{{ category.name }}</NuxtLink></li>
          </ul>
        </nav>

        <nav class="shop-end-group" :aria-label="t('modern.footerInformation')">
          <h2>{{ t('assistance.eyebrow') }}</h2>
          <ul>
            <li><NuxtLink to="/#comment-commander">{{ t('modern.howToOrder') }}</NuxtLink></li>
            <li><SizeGuideLink>{{ t('footer.sizing') }}</SizeGuideLink></li>
            <li><NuxtLink :to="storefront.shipping">{{ t('footer.shipping') }}</NuxtLink></li>
            <li v-if="whatsapp || store?.email"><NuxtLink :to="storefront.contact">{{ t('modern.contactUs') }}</NuxtLink></li>
          </ul>
        </nav>
      </div>

      <div class="shop-end-bottom">
        <small><span class="shop-end-stitch" aria-hidden="true" />{{ t('modern.copyright', { year, brand: store?.name || t('brand') }) }}</small>
        <nav :aria-label="t('modern.legalInformation')">
          <NuxtLink v-for="link in legalLinks" :key="link.path" :to="link.path">{{ t(link.label) }}</NuxtLink>
        </nav>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.shop-end { background:var(--street-black); color:var(--street-text); padding-block:clamp(1.35rem,3.2vw,2.7rem) .55rem; }
.shop-end-grid { display:grid; grid-template-columns:minmax(0,.95fr) minmax(0,1.15fr) minmax(0,.9fr); gap:clamp(.9rem,3vw,2.5rem); padding-bottom:clamp(.8rem,2vw,1.5rem); }
.shop-end-brand .shop-wordmark img { width:clamp(7.4rem,14vw,10.7rem); height:auto; }
.shop-end-brand > p { color:var(--street-text-muted); max-width:30ch; margin-top:.5rem; font-size:.85rem; }
.shop-end-location { display:flex; align-items:center; gap:.4rem; }
.shop-end-group h2 { font:750 .94rem/1.25 var(--street-font-body); margin-bottom:.26rem; color:var(--street-text); }
.shop-end-group ul { display:grid; align-content:start; }
.shop-end-group a { display:flex; align-items:center; width:fit-content; min-height:33px; color:var(--street-text-muted); font-size:.84rem; overflow-wrap:anywhere; }
.shop-end-group a:hover,.shop-end-bottom a:hover { color:var(--street-accent-ink); }
.shop-end-stitch { display:inline-block; margin-inline-end:.55rem; width:1.25rem; height:.3rem; transform:skewX(-24deg); background:var(--street-accent); }
.shop-end-bottom { border-top:1px solid var(--street-border); padding-top:.35rem; display:flex; align-items:center; justify-content:space-between; gap:0 .85rem; flex-wrap:wrap; font-size:.76rem; color:var(--street-text-muted); }
.shop-end-bottom nav { display:flex; flex-wrap:wrap; gap:0 clamp(.7rem,1.8vw,1.45rem); }
.shop-end-bottom a { display:flex; align-items:center; min-height:44px; }
@media(min-width:930px) { .shop-end-explore ul { grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:.65rem; } }
@media(max-width:700px) {
  .shop-end-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:.85rem .6rem; }
  .shop-end-brand { grid-column:1/-1; padding-bottom:.85rem; border-bottom:1px solid var(--street-border); }
  .shop-end-group a { min-height:44px; line-height:1.22; }
  .shop-end-bottom { padding-top:.65rem; }
  .shop-end-bottom nav { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); width:100%; }
}
</style>
