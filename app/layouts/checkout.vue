<script setup lang="ts">
import { storefront } from '~/data/storefront'
const { t, localeProperties } = useI18n()
const year = new Date().getFullYear()
useHead(() => ({ htmlAttrs: { lang: localeProperties.value.language } }))
</script>

<template>
  <div class="street-objects shop-shell checkout-shell">
    <header class="checkout-header" data-retail-surface="dark">
      <div class="street-container">
        <NuxtLink :to="storefront.cart" class="checkout-back"><Icon name="ph:arrow-left-bold" aria-hidden="true" /> {{ t('checkout.back') }}</NuxtLink>
        <NuxtLink :to="storefront.home" :aria-label="t('navigation.home')" class="checkout-brand">
          <img src="/images/sneaklab-logo.webp" alt="" width="1086" height="362">
        </NuxtLink>
      </div>
    </header>
    <slot />
    <footer class="checkout-footer">
      <div class="street-container">
        <small>{{ t('modern.copyright', { year, brand: t('brand') }) }}</small>
        <nav :aria-label="t('footer.practical')">
          <NuxtLink :to="storefront.terms">{{ t('checkout.terms') }}</NuxtLink>
          <NuxtLink :to="storefront.privacy">{{ t('checkout.privacy') }}</NuxtLink>
        </nav>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.checkout-shell { min-height:100dvh; display:flex; flex-direction:column; }
.checkout-header { position:sticky; inset-block-start:0; z-index:var(--street-layer-sticky); background:var(--street-page); color:var(--street-text); }
.checkout-header .street-container { min-height:65px; display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:.6rem; }
.checkout-brand img { display:block; width:clamp(6rem,12vw,9.4rem); height:auto; }
.checkout-back { display:flex; align-items:center; gap:.38rem; width:max-content; min-height:44px; font-size:.8rem; font-weight:700; }
.checkout-back:hover,.checkout-footer a:hover { text-decoration:underline; }
.checkout-footer { margin-top:auto; border-top:1px solid var(--street-border); }
.checkout-footer .street-container { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.45rem 1rem; padding-block:1rem max(1rem,env(safe-area-inset-bottom)); color:var(--street-text-muted); font-size:.75rem; }
.checkout-footer nav { display:flex; flex-wrap:wrap; gap:.85rem; }
@media(max-width:520px) {
  .checkout-header .street-container { grid-template-columns:1fr auto; min-height:58px; }
  .checkout-back { font-size:.73rem; }
}
</style>
