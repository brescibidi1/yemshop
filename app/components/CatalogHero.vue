<script setup lang="ts">
import type { PublicCategory } from '~~/shared/category'
import { homeCampaigns } from '~/data/home-campaigns'
import { storefront } from '~/data/storefront'

defineProps<{ title: string; description?: string; category?: PublicCategory }>()
const { t } = useI18n()
</script>

<template>
  <header id="categories" class="catalog-hero" data-retail-surface="dark">
    <div class="street-container catalog-hero-inner">
      <nav class="catalog-crumb" :aria-label="t('shop.breadcrumb')">
        <NuxtLink :to="storefront.home">{{ t('commerce.home') }}</NuxtLink>
        <Icon name="ph:caret-right" aria-hidden="true" />
        <template v-if="category"><NuxtLink :to="storefront.collections">{{ t('footer.collections') }}</NuxtLink><Icon name="ph:caret-right" aria-hidden="true" /></template>
        <span aria-current="page">{{ title }}</span>
      </nav>
      <div class="catalog-hero-copy">
        <p data-catalog-copy class="catalog-kicker">{{ t('brand') }} <span>{{ t('footer.collections') }}</span></p>
        <h1 data-catalog-copy>{{ title }}</h1>
        <p v-if="description" data-catalog-copy class="catalog-description">{{ description }}</p>
      </div>
      <div class="catalog-hero-art" :data-category="category?.previewKey" aria-hidden="true">
        <span class="catalog-sweep" data-catalog-art />
        <img v-if="category?.image" :src="category.image" width="340" height="210" alt="" data-catalog-art>
        <template v-else-if="!category">
          <img :src="homeCampaigns.sneakers" width="340" height="210" alt="" data-catalog-art>
          <img :src="homeCampaigns.bags" class="catalog-hero-secondary" width="220" height="140" alt="" data-catalog-art>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.catalog-hero { overflow:hidden; background:var(--street-page); color:var(--street-text); scroll-margin-top:var(--catalog-header,7rem); }
.catalog-hero-inner { position:relative; isolation:isolate; padding-block:1rem clamp(1.55rem,3vw,3rem); }
.catalog-crumb { display:flex; flex-wrap:wrap; align-items:center; gap:.5rem; color:var(--street-text-muted); font-size:.76rem; }
.catalog-crumb .iconify { font-size:.68rem; }
.catalog-crumb a:hover { color:var(--street-text); text-decoration:underline; }
.catalog-hero-copy { position:relative; z-index:1; padding-top:clamp(.95rem,2.3vw,2.4rem); width:60%; }
.catalog-kicker { display:flex; align-items:center; flex-wrap:wrap; gap:.3rem .55rem; font:800 .73rem/1.2 var(--street-font-body); }
.catalog-kicker::before { content:''; width:1.6rem; height:3px; background:var(--street-accent); transform:skewX(-26deg); }
.catalog-kicker span { color:var(--street-accent-ink); }
.catalog-hero h1 { font:600 clamp(2.2rem,5.2vw,5.25rem)/1.03 var(--street-font-display); margin:.35rem 0 .5rem; overflow-wrap:break-word; }
.catalog-description { color:var(--street-text-muted); max-width:57ch; font-size:clamp(.8rem,1.25vw,1rem); line-height:1.45; }
.catalog-hero-art { position:absolute; inset:6% 0 0 auto; width:43%; display:grid; place-items:center; isolation:isolate; }
.catalog-sweep { position:absolute; width:88%; height:54%; background:var(--street-accent); transform:skewX(-22deg) rotate(-7deg); border-radius:1rem .3rem 1rem .25rem; }
.catalog-sweep::after { content:''; position:absolute; inset:-10% 5% 11% -5%; border:1px solid var(--street-accent); border-radius:inherit; }
.catalog-hero-art img { position:absolute; z-index:1; width:78%; height:100%; object-fit:contain; rotate:-7deg; }
.catalog-hero-art:not([data-category]) img:first-of-type { left:-2%; width:73%; }
.catalog-hero-art .catalog-hero-secondary { inset:auto 6% 1% auto; width:40%; height:60%; rotate:8deg; }
.catalog-hero-art[data-category=shirts] img,.catalog-hero-art[data-category=wallets] img { height:90%; }
.catalog-hero-art[data-category=heels] .catalog-sweep,.catalog-hero-art[data-category=caps] .catalog-sweep { transform:skewX(-22deg) rotate(6deg); }
@media(max-width:700px) {
 .catalog-hero-inner { padding-block:.75rem 1.25rem; }
 .catalog-hero-copy { width:auto; padding-top:.95rem; }
 .catalog-hero h1 { max-width:78%; font-size:clamp(1.75rem,7.8vw,3.4rem); }
 .catalog-description { max-width:66%; font-size:.79rem; }
 .catalog-hero-art { inset:1.85rem -10% .15rem auto; width:43%; }
 .catalog-sweep { width:74%; height:43%; opacity:.7; }
 .catalog-hero-art img { width:72%; height:86%; }
 .catalog-hero-art:not([data-category]) img:first-of-type { left:2%; width:78%; }
 .catalog-hero-art .catalog-hero-secondary { display:none; }
}
</style>
