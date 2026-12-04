<script setup lang="ts">
import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'
defineProps<{ cartCount: number }>()
const emit = defineEmits<{ openCart: [] }>()
const { t } = useI18n()
const route = useRoute()
const logoFailed = ref(false)
const whatsapp = useShopWhatsApp()
const store = useStorefrontSettings()
const { data: categories } = useShopCategories()
const mobile = ref(false)
watch(() => route.fullPath, () => { mobile.value = false })

let mobileViewport: MediaQueryList | undefined
function closeOnDesktop() {
  if (!mobileViewport?.matches) mobile.value = false
}
onMounted(() => {
  mobileViewport = window.matchMedia('(max-width: 700px)')
  mobileViewport.addEventListener('change', closeOnDesktop)
})
onUnmounted(() => mobileViewport?.removeEventListener('change', closeOnDesktop))
</script>

<template>
  <header class="commerce-header">
    <div class="commerce-utility">
      <div class="street-container commerce-utility-inner">
        <span class="commerce-utility-note"><WhatsAppLogo v-if="store?.acceptingOrders" /> {{ t(store?.acceptingOrders ? 'modern.whatsapp' : 'storeSettings.public.catalog') }}</span>
        <nav :aria-label="t('footer.practical')">
          <NuxtLink :to="storefront.sizing">{{ t('footer.sizing') }}</NuxtLink>
          <NuxtLink :to="storefront.shipping">{{ t('footer.shipping') }}</NuxtLink>
          <NuxtLink v-if="whatsapp || store?.email" :to="storefront.contact">{{ t('footer.contact') }}</NuxtLink>
        </nav>
      </div>
    </div>
    <div class="street-container commerce-header-main">
      <div class="commerce-menu"><StreetIconButton class="commerce-overlay-control" icon="ph:list-bold" :label="t('shop.menu')" aria-haspopup="dialog" aria-controls="shop-mobile-menu" @click="mobile = true" /></div>
      <NuxtLink to="/" class="shop-wordmark" :aria-label="t('navigation.home')"><img v-if="!logoFailed" src="/images/sneaklab-logo.webp" alt="" width="1086" height="362" @error="logoFailed = true"><span v-else>{{ t('brand') }}</span></NuxtLink>
      <nav class="commerce-nav" :aria-label="t('collections.navigation')">
        <NuxtLink to="/">{{ t('modern.discover') }}</NuxtLink>
        <NuxtLink v-for="category in categories" :key="category.id" :to="categoryHref(category)">{{ category.name }}</NuxtLink>
      </nav>
      <div class="commerce-search"><AppSearch /></div>
      <button type="button" class="commerce-bag" :aria-label="t('cart.openLabel', { quantity: t('cart.itemCount', cartCount) })" aria-haspopup="dialog" aria-controls="lookbook-cart" @click="emit('openCart')">
        <Icon name="ph:shopping-cart-bold" mode="svg" aria-hidden="true" /><span class="commerce-bag-count">{{ cartCount }}</span>
      </button>
    </div>
    <StreetDialog v-model="mobile" id="shop-mobile-menu" placement="end" class="commerce-mobile-menu" data-retail-surface="dark" :title="t('shop.menu')" sequence>
      <template #title>
        <img v-if="!logoFailed" class="mobile-brand-art" src="/images/sneaklab-logo.webp" alt="" width="1086" height="362" @error="logoFailed = true">
        <span :class="{ 'sr-only': !logoFailed }">{{ logoFailed ? t('brand') : t('shop.menu') }}</span>
      </template>
      <div class="mobile-shopping-intro" data-dialog-enter>
        <p>{{ t('modern.menuIntro') }}</p>
        <span aria-hidden="true" />
      </div>
      <nav class="mobile-shopping" :aria-label="t('collections.navigation')">
        <NuxtLink :to="storefront.collections" class="mobile-shopping-feature" data-dialog-enter @click="mobile = false">
          {{ t('navigation.allPieces') }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" />
        </NuxtLink>
        <NuxtLink v-for="entry in categories" :key="entry.id" :to="categoryHref(entry)" class="mobile-shopping-category" :class="{ 'mobile-shopping-sneakers': entry.previewKey === 'sneakers' }" @click="mobile = false">
          <span class="mobile-shopping-label"><span data-menu-label>{{ entry.name }}</span></span>
          <span class="mobile-shopping-image" aria-hidden="true">
            <img v-if="entry.image" :src="entry.image" alt="" width="108" height="72" fetchpriority="low" data-menu-image>
          </span>
          <Icon name="ph:arrow-up-right" class="mobile-shopping-arrow" aria-hidden="true" />
        </NuxtLink>
      </nav>
      <nav class="mobile-shopping-help" :aria-label="t('modern.footerInformation')" data-dialog-enter>
        <NuxtLink :to="storefront.sizing" @click="mobile = false">{{ t('footer.sizing') }}<Icon name="ph:arrow-right" aria-hidden="true" /></NuxtLink>
        <NuxtLink :to="storefront.shipping" @click="mobile = false">{{ t('footer.shipping') }}<Icon name="ph:arrow-right" aria-hidden="true" /></NuxtLink>
        <NuxtLink to="/#comment-commander" @click="mobile = false">{{ t('modern.howToOrder') }}<Icon name="ph:arrow-right" aria-hidden="true" /></NuxtLink>
      </nav>
      <ShopSocialLinks class="mobile-shopping-social" featured data-dialog-enter />
    </StreetDialog>
  </header>
</template>

<style scoped>
.commerce-header-main .shop-wordmark { display:flex; align-items:center; min-height:44px; color:var(--street-cream); font:700 clamp(1.15rem,2.4vw,1.85rem)/1.15 var(--street-font-body); letter-spacing:normal; }
.commerce-header-main .shop-wordmark img,.mobile-brand-art { display:block; width:clamp(6.8rem,13vw,10rem); }
.commerce-header-main .shop-wordmark img,.mobile-brand-art { height:auto; aspect-ratio:3; object-fit:contain; }

.commerce-header-main .commerce-menu :deep(button) { color:inherit; }
.commerce-mobile-menu[open] { grid-template-rows:minmax(0,1fr); }
.commerce-mobile-menu:deep(.overlay-panel) { width:100%; height:100%; min-height:0; gap:0; padding:0; border:0; border-radius:0; background:var(--street-page); color:var(--street-text); box-shadow:none; }
.commerce-mobile-menu:deep(.overlay-heading) {
  min-height:calc(3.45rem + env(safe-area-inset-top));
  padding:env(safe-area-inset-top) max(.85rem,env(safe-area-inset-right)) 0 max(.85rem,env(safe-area-inset-left));
  border-bottom:1px solid var(--street-border);
}
.commerce-mobile-menu:deep(.overlay-heading h2) { font:700 1.15rem/1.15 var(--street-font-body); }
.commerce-mobile-menu:deep(.overlay-heading button) { border:0; color:var(--street-text); background:transparent; }
.commerce-mobile-menu:deep(.overlay-heading button:hover) { background:var(--street-surface-subtle); color:var(--street-text); }
.commerce-mobile-menu:deep(.overlay-heading button:active) { background:var(--street-accent-soft); color:var(--street-accent-ink); }
.commerce-mobile-menu:deep(.overlay-content) {
  min-height:0;
  padding:.85rem max(1rem,env(safe-area-inset-right)) calc(1rem + env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left));
  scrollbar-width:thin;
  scrollbar-color:#6a605c transparent;
}
.commerce-mobile-menu :focus-visible { outline:2px solid var(--street-focus); outline-offset:-2px; }
.mobile-shopping-intro { display:flex; flex-wrap:wrap; align-items:baseline; gap:.28rem .65rem; margin-bottom:.85rem; }
.mobile-shopping-intro p { font:600 clamp(1.65rem,7vw,2.12rem)/1.08 var(--street-font-display); }
.mobile-shopping-intro > span { display:inline-block; width:2rem; height:.35rem; border-top:2px solid var(--street-accent); border-radius:70% 40% 0 0; transform:rotate(-10deg); }
.mobile-shopping { display:grid; }
.mobile-shopping-feature,.mobile-shopping-category { position:relative; display:grid; align-items:center; min-height:46px; min-width:0; }
.mobile-shopping-feature {
  grid-template-columns:minmax(0,1fr) auto;
  gap:.7rem;
  margin-bottom:.32rem;
  padding-inline:.77rem;
  background:var(--street-accent);
  color:var(--street-black);
  font:800 .86rem/1.2 var(--street-font-body);
  border-radius:.44rem;
}
.mobile-shopping-feature[aria-current=page] { box-shadow:inset .25rem 0 var(--street-cream); }
.mobile-shopping-feature:is(:hover,:focus-visible) { background:var(--street-action-hover); }
.mobile-shopping-feature:active { background:var(--street-action-pressed); color:var(--street-white); }
.mobile-shopping-category {
  grid-template-columns:minmax(0,1fr) minmax(4.25rem,31%) 1.1rem;
  gap:.6rem;
  padding-inline:.3rem .43rem;
  border-bottom:1px solid var(--street-border);
  font:750 clamp(1.05rem,4.75vw,1.38rem)/1.16 var(--street-font-body);
}
.mobile-shopping-category:is(:hover,:focus-visible) { background:var(--street-surface); }
.mobile-shopping-category:active { background:var(--street-accent-soft); }
.mobile-shopping-label { overflow:hidden; padding-block:.07em; }
.mobile-shopping-label > span { display:block; }
.mobile-shopping-image { position:relative; isolation:isolate; display:grid; place-items:center; height:44px; }
.mobile-shopping-image::before { content:''; position:absolute; z-index:-1; width:72%; height:63%; background:#82756a; transform:skewX(-23deg); opacity:.42; }
.mobile-shopping-image img { width:100%; height:44px; object-fit:contain; transition:translate .18s ease; }
.mobile-shopping-arrow { color:var(--street-text-muted); font-size:.95rem; transition:translate .18s ease; }
.mobile-shopping-category:is(:hover,:focus-visible,:active) img { translate:-4px 0; }
.mobile-shopping-category:is(:hover,:focus-visible,:active) .mobile-shopping-arrow { translate:2px -2px; color:var(--street-accent-ink); }
.mobile-shopping-sneakers { min-height:59px; color:var(--street-accent); font-size:clamp(1.23rem,5.5vw,1.6rem); }
.mobile-shopping-sneakers .mobile-shopping-image { height:55px; }
.mobile-shopping-sneakers img { height:55px; }
.mobile-shopping-sneakers .mobile-shopping-image::before { background:var(--street-accent); opacity:1; height:55%; }
.mobile-shopping-sneakers .mobile-shopping-arrow { color:var(--street-accent); }
.mobile-shopping-category[aria-current=page] { color:var(--street-accent-ink); background:var(--street-accent-soft); box-shadow:inset .18rem 0 var(--street-accent); padding-inline-start:.7rem; }
.mobile-shopping-help { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 .75rem; margin-top:.6rem; }
.mobile-shopping-help a { display:flex; justify-content:space-between; align-items:center; gap:.35rem; min-height:44px; padding-inline:.3rem; color:var(--street-text-muted); font:650 .78rem/1.25 var(--street-font-body); }
.mobile-shopping-help a:is(:hover,:active,:focus-visible) { color:var(--street-accent-ink); }
.mobile-shopping-social { margin-top:.35rem; padding-top:.65rem; border-top:1px solid var(--street-border); }
.mobile-shopping-social:deep(ul) { gap:.4rem; }
.mobile-shopping-social:deep(li > :is(a, button)) {
  display:flex;
  align-items:center;
  justify-content:center;
  gap:.3rem;
  min-height:44px;
  padding:.3rem .15rem;
  border:0;
  border-radius:.35rem;
  background:var(--street-surface);
  color:var(--street-text);
}
.mobile-shopping-social:deep(li > :is(a,button) > span) { align-self:center; font-size:clamp(.65rem,2.8vw,.78rem); font-weight:650; }
.mobile-shopping-social:deep(li > :is(a,button) > .iconify:first-child) { flex:none; font-size:1rem; color:var(--street-accent-ink); }
.mobile-shopping-social:deep(.shop-social-arrow) { display:none; }
.mobile-shopping-social:deep(li > a:is(:hover,:focus-visible)) { background:var(--street-surface-subtle); color:var(--street-cream); }
.mobile-shopping-social:deep(li > a:active) { background:var(--street-accent-soft); color:var(--street-accent-ink); }
@media (max-width:350px) {
  .mobile-shopping-intro p { font-size:1.48rem; }
  .mobile-shopping-help a { font-size:.73rem; }
  .mobile-shopping-help a:last-child { grid-column:1/-1; justify-content:start; gap:.65rem; }
}
@media (prefers-reduced-motion:reduce) {
  .mobile-shopping-category img,.mobile-shopping-arrow { transition:none; }
  .mobile-shopping-category:is(:hover,:focus-visible,:active) :is(img,.mobile-shopping-arrow) { translate:none; }
}
</style>
