<script setup lang="ts">
import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'

const { t } = useI18n()
const whatsapp = useShopWhatsApp()
const store = useStorefrontSettings()
const social = useShopSocial()
const { data: newsletter } = await useFetch('/api/newsletter', { default: () => ({ enabled: false }) })
const { data: categories } = useShopCategories()
const groups = computed(() => [
  { title: 'modern.footerExplore', links: [
    { path: storefront.collections, label: 'navigation.allPieces' },
    ...(categories.value ?? []).slice(0, 3).map(category => ({ path: categoryHref(category), label: category.name, literal: true })),
    { path: '/?selection=accessoires#incontournables', label: 'modern.accessories' },
  ] },
  { title: 'modern.footerInformation', links: [
    { path: '/#comment-commander', label: 'modern.howToOrder' },
    { path: storefront.sizing, label: 'footer.sizing' },
    { path: storefront.shipping, label: 'footer.shipping' },
    ...(whatsapp.value || store.value?.email ? [{ path: storefront.contact, label: 'modern.contactUs' }] : []),
  ] },
])
const legalLinks = [
  { path: storefront.terms, label: 'modern.footerTerms' },
  { path: storefront.privacy, label: 'footer.privacy' },
  { path: storefront.legal, label: 'institutional.mentions-legales.title' },
  { path: storefront.cookies + '#preferences', label: 'modern.cookiePreferences' },
]
const email = ref('')
const loading = ref(false)
const status = ref<'success' | 'error'>()

const mobile = ref(false)
const year = new Date().getUTCFullYear()
let media: MediaQueryList | undefined
function updateLayout() { mobile.value = media?.matches ?? false }
onMounted(() => {
  media = window.matchMedia('(max-width: 700px)')
  updateLayout()
  media.addEventListener('change', updateLayout)
})
onUnmounted(() => media?.removeEventListener('change', updateLayout))

async function subscribe() {
  if (loading.value) return
  loading.value = true
  status.value = undefined
  try {
    await $fetch('/api/newsletter', { method: 'POST', body: { email: email.value } })
    email.value = ''
    status.value = 'success'
  } catch {
    status.value = 'error'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <footer class="commerce-footer shop-end" data-retail-surface="dark">
    <div class="street-container">
      <div class="shop-end-grid">
        <div class="shop-end-brand">
          <NuxtLink to="/" class="shop-wordmark"><img src="/images/sneaklab-logo.webp" :alt="t('brand')" width="1086" height="362" loading="lazy"></NuxtLink>
          <p>{{ t('sculpturalHero.description') }}</p>
          <p class="shop-end-location"><Icon name="ph:map-pin" aria-hidden="true" />{{ t('modern.country') }}</p>
          <form v-if="newsletter?.enabled" class="shop-end-newsletter" @submit.prevent="subscribe">
            <StreetTextInput v-model="email" type="email" required autocomplete="email" maxlength="254" :label="t('footer.newsletter.email')" />
            <StreetButton type="submit" :loading="loading">{{ t('footer.newsletter.submit') }}</StreetButton>
            <StreetInlineFeedback v-if="status" :tone="status">{{ t('footer.newsletter.' + status) }}</StreetInlineFeedback>
          </form>
        </div>

        <details v-for="group in groups" :key="group.title" :open="!mobile" class="shop-end-group">
          <summary>{{ t(group.title) }} <Icon name="ph:plus" aria-hidden="true" /></summary>
          <h2>{{ t(group.title) }}</h2>
          <nav :aria-label="t(group.title)">
            <NuxtLink v-for="link in group.links" :key="link.path" :to="link.path">{{ 'literal' in link ? link.label : t(link.label) }}</NuxtLink>
          </nav>
        </details>
      </div>

      <div v-if="social.length" class="shop-end-community">
        <div class="shop-end-community-copy">
          <span class="shop-end-community-mark" aria-hidden="true"><Icon name="ph:arrow-up-right-bold" /></span>
          <div>
            <h2>{{ t('modern.communityTitle') }}</h2>
            <p>{{ t('modern.communityCopy') }}</p>
          </div>
        </div>
        <ShopSocialLinks featured />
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
.shop-end-brand .shop-wordmark img { width:clamp(7.5rem,16vw,11rem); height:auto; }
.shop-end { background:var(--street-black); color:var(--street-text); padding-block:clamp(1.75rem,4vw,3.75rem) .9rem; }
.shop-end-grid { display:grid; grid-template-columns:minmax(0,1fr) repeat(2,minmax(0,1fr)); gap:clamp(1rem,4vw,3rem); padding-block:0 clamp(1.9rem,4vw,3.25rem); }
.shop-end-community { display:grid; grid-template-columns:minmax(0,.83fr) minmax(0,1.17fr); gap:clamp(1rem,3.5vw,3rem); align-items:center; padding:clamp(1rem,2vw,1.7rem); margin-block-end:clamp(1.4rem,2.7vw,2.4rem); border-inline-start:3px solid var(--street-accent); background:var(--street-surface); }
.shop-end-community-copy { display:flex; align-items:start; gap:clamp(.65rem,2vw,1.15rem); }
.shop-end .shop-end-community-copy h2 { max-width:22ch; font:600 clamp(1.5rem,2.9vw,2.7rem)/1.07 var(--street-font-display); letter-spacing:normal; margin-bottom:.65rem; text-wrap:balance; }
.shop-end-community-copy p { color:#ddd3cd; max-width:34ch; font-size:.94rem; }
.shop-end-community-mark { display:grid; flex:none; place-items:center; width:clamp(2.2rem,4vw,3.1rem); aspect-ratio:1; border-radius:50%; color:#181818; background:var(--street-accent); font-size:clamp(1rem,2vw,1.35rem); }
.shop-end-stitch { display:inline-block; margin-inline-end:.65rem; width:1.45rem; height:.45rem; transform:skewX(-24deg); background:var(--street-accent); border-radius:1px; }
.shop-end-brand > p { color:#d0d0d0; max-width:29ch; margin-top:.8rem; font-size:.93rem; }
.shop-end-location,.shop-end-bottom a { display:flex; gap:.5rem; align-items:center; }
.shop-end h2,.shop-end summary { font:700 1rem/1.2 var(--street-font-body); margin-bottom:.65rem; }
.shop-end summary { display:none; }
.shop-end-group nav { display:grid; }
.shop-end .shop-end-group nav { border:0; padding:0; }
.shop-end-group a { display:flex; align-items:center; width:fit-content; min-height:34px; color:#e2e2e2; font-size:.9rem; }
.shop-end-newsletter { display:grid; gap:.55rem; margin-top:.85rem; }
.shop-end-newsletter :deep(input) { color:#181818; }
.shop-end-newsletter :deep(.street-action) { background:white; color:#181818; }
.shop-end-bottom { border-top:1px solid #505050; padding-top:.65rem; display:flex; align-items:center; justify-content:space-between; gap:.35rem 1rem; flex-wrap:wrap; font-size:.85rem; }
.shop-end-bottom nav { display:flex; flex-wrap:wrap; gap:0 clamp(.8rem,2vw,1.6rem); }
.shop-end-bottom a { color:#e2e2e2; min-height:44px; }
.shop-end-bottom small { color:#c6c6c6; }
.shop-end :focus-visible { outline-color:white; }
@media(max-width:700px) {
  .shop-end-community { grid-template-columns:1fr; gap:1.15rem; }
  .shop-end .shop-end-community-copy h2 { max-width:16ch; }
  .shop-end .shop-end-grid { display:flex; flex-direction:column; gap:0; padding-bottom:.4rem; }
  .shop-end-brand { padding-bottom:1.5rem; }
  .shop-end-bottom { margin-top:1rem; align-items:start; flex-direction:column; }

  .shop-end-group { border-top:1px solid #505050; }
  .shop-end-group h2 { display:none; }
  .shop-end-group summary { display:flex; align-items:center; justify-content:space-between; min-height:52px; cursor:pointer; list-style:none; margin:0; }
  .shop-end-group summary::-webkit-details-marker { display:none; }
  .shop-end-group summary .iconify { transition:transform .16s ease; }
  .shop-end-group[open] summary .iconify { transform:rotate(45deg); }
  .shop-end-group[open] nav { animation:shop-end-reveal .18s ease-out; padding-bottom:.55rem; }
  .shop-end-group nav a { min-height:44px; }
}
@media (max-width:360px) { .shop-end-bottom { align-items:start; flex-direction:column; } }
@media (prefers-reduced-motion:reduce) {
  .shop-end-group[open] nav { animation:none; }
  .shop-end-group summary .iconify { transition:none; }
}
@keyframes shop-end-reveal { from { opacity:.5; transform:translateY(-4px); } }
</style>
