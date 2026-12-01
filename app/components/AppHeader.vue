<script setup lang="ts">
import { shopCategories, storefront } from '~/data/storefront'
import { homeCampaigns } from '~/data/home-campaigns'
defineProps<{ cartCount: number }>()
const emit = defineEmits<{ openCart: [] }>()
const { t } = useI18n()
const route = useRoute()
const logoFailed = ref(false)
const whatsapp = useShopWhatsApp()
const mobile = ref(false)
const categoryRows = [shopCategories.slice(0, 2), shopCategories.slice(2, 4), shopCategories.slice(4)]
watch(() => route.fullPath, () => { mobile.value = false })
</script>

<template>
  <header class="commerce-header">
    <div class="commerce-utility">
      <div class="street-container commerce-utility-inner">
        <span class="commerce-utility-note"><WhatsAppLogo /> {{ t('modern.whatsapp') }}</span>
        <nav :aria-label="t('footer.practical')">
          <NuxtLink :to="storefront.sizing">{{ t('footer.sizing') }}</NuxtLink>
          <NuxtLink :to="storefront.shipping">{{ t('footer.shipping') }}</NuxtLink>
          <NuxtLink v-if="whatsapp" :to="storefront.contact">{{ t('footer.contact') }}</NuxtLink>
        </nav>
      </div>
    </div>
    <div class="street-container commerce-header-main">
      <div class="commerce-menu"><StreetIconButton class="commerce-overlay-control" icon="ph:list-bold" :label="t('shop.menu')" aria-haspopup="dialog" aria-controls="shop-mobile-menu" @click="mobile = true" /></div>
      <NuxtLink to="/" class="shop-wordmark" :aria-label="t('navigation.home')"><img v-if="!logoFailed" src="/images/yem-shop-logo.png" alt="" width="2172" height="724" @error="logoFailed = true"><span v-else>{{ t('brand') }}</span></NuxtLink>
      <nav class="commerce-nav" :aria-label="t('collections.navigation')">
        <NuxtLink to="/">{{ t('modern.discover') }}</NuxtLink>
        <NuxtLink v-for="category in shopCategories" :key="category.id" :to="category.path">{{ t(category.label) }}</NuxtLink>
      </nav>
      <div class="commerce-search"><AppSearch /></div>
      <button type="button" class="commerce-bag" :aria-label="t('cart.openLabel', { quantity: t('cart.itemCount', cartCount) })" aria-haspopup="dialog" aria-controls="lookbook-cart" @click="emit('openCart')">
        <Icon name="ph:shopping-cart-bold" mode="svg" aria-hidden="true" /><span class="commerce-bag-count">{{ cartCount }}</span>
      </button>
    </div>
    <StreetDialog v-model="mobile" id="shop-mobile-menu" placement="end" class="commerce-mobile-menu" :title="t('brand')" sequence>
      <template #title>
        <img v-if="!logoFailed" class="mobile-brand-art" src="/images/yem-shop-logo.png" alt="" width="2172" height="724" @error="logoFailed = true">
        <span :class="{ 'sr-only': !logoFailed }">{{ t('brand') }}</span>
      </template>
      <div class="mobile-shopping-intro" data-dialog-enter>
        <h3>{{ t('modern.menuIntro') }}</h3>
        <NuxtLink :to="storefront.collections" class="mobile-shopping-feature" @click="mobile = false">
          {{ t('modern.menuExplore') }} <Icon name="ph:arrow-up-right" aria-hidden="true" />
        </NuxtLink>
      </div>
      <nav class="mobile-shopping" :aria-label="t('collections.navigation')">
        <div v-for="row in categoryRows" :key="row[0]?.id" class="mobile-shopping-row" data-dialog-enter>
          <NuxtLink v-for="entry in row" :key="entry.id" :to="entry.path" class="mobile-shopping-category" @click="mobile = false">
            <img :src="homeCampaigns[entry.id]" alt="" width="108" height="72" fetchpriority="low">
            <span>{{ t(entry.label) }}<Icon name="ph:arrow-up-right" aria-hidden="true" /></span>
          </NuxtLink>
        </div>
      </nav>
      <nav class="mobile-shopping-help" :aria-label="t('modern.footerInformation')" data-dialog-enter>
        <NuxtLink :to="storefront.sizing" @click="mobile = false">{{ t('footer.sizing') }}</NuxtLink>
        <NuxtLink :to="storefront.shipping" @click="mobile = false">{{ t('footer.shipping') }}</NuxtLink>
      </nav>
      <ShopSocialLinks class="mobile-shopping-social" data-dialog-enter />
    </StreetDialog>
  </header>
</template>

<style scoped>
.commerce-header-main .shop-wordmark { display:flex; align-items:center; min-height:44px; color:var(--street-cream); font:700 clamp(1.15rem,2.4vw,1.85rem)/1.15 var(--street-font-body); letter-spacing:normal; }
.commerce-header-main .shop-wordmark img,.mobile-brand-art { display:block; width:clamp(6.8rem,13vw,10rem); }
.commerce-header-main .shop-wordmark img,.mobile-brand-art { height:auto; aspect-ratio:3; object-fit:contain; }

.commerce-mobile-menu:deep(.overlay-panel) { width:100%; border:0; padding:0; gap:0; color:#181818; background:#fff; }
.commerce-mobile-menu:deep(.overlay-heading) { min-height:4rem; padding:env(safe-area-inset-top) max(1.2rem,env(safe-area-inset-right)) 0 max(1.2rem,env(safe-area-inset-left)); border-bottom:1px solid #424242; background:var(--street-black); color:white; }
.commerce-header-main .commerce-menu :deep(button) { color:inherit; }
.commerce-mobile-menu:deep(.overlay-heading button) { color:var(--street-cream); }
.commerce-mobile-menu:deep(.overlay-heading h2) { font:600 1.55rem/1.15 var(--street-font-display); letter-spacing:normal; }
.commerce-mobile-menu:deep(.overlay-content) { padding:1rem max(1.2rem,env(safe-area-inset-right)) max(1.5rem,env(safe-area-inset-bottom)) max(1.2rem,env(safe-area-inset-left)); }
.mobile-shopping-intro h3 { font:600 clamp(1.65rem,7vw,2.3rem)/1.14 var(--street-font-display); letter-spacing:normal; }
.mobile-shopping-feature { display:inline-flex; align-items:center; gap:.45rem; min-height:44px; color:var(--street-accent-ink); font-weight:720; }
.mobile-shopping-feature:hover,.mobile-shopping-help a:hover { text-decoration:underline; }
.mobile-shopping { display:grid; gap:.55rem; margin-top:.4rem; }
.mobile-shopping-row { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.55rem; }
.mobile-shopping-category { display:grid; grid-template-rows:clamp(3rem,15vw,4.2rem) auto; padding:.35rem .65rem .58rem; border-radius:10px; background:#f5f5f5; border:1px solid transparent; font-size:.88rem; font-weight:690; }
.mobile-shopping-category img { display:block; width:100%; height:100%; object-fit:contain; }
.mobile-shopping-category span { display:flex; justify-content:space-between; align-items:center; gap:.3rem; }
.mobile-shopping-category .iconify { flex:none; font-size:.88rem; }
.mobile-shopping-category[aria-current="page"] { background:#fff4ee; color:var(--street-accent-ink); border-color:var(--street-accent); }
.mobile-shopping-category:hover { background:#eee; }
.mobile-shopping-help { display:flex; flex-wrap:wrap; gap:0 1rem; margin-top:.8rem; }
.mobile-shopping-help a { display:flex; align-items:center; min-height:44px; font-size:.875rem; }
.mobile-shopping-social { border-top:1px solid #eaeaea; padding-top:.85rem; margin-top:.25rem; }
</style>
