<script setup lang="ts">
import { isInstitutionalPage } from '~/data/institutional'
import { storefront } from '~/data/storefront'

definePageMeta({
  validate: route => isInstitutionalPage(route.params.information),
})

const route = useRoute()
const { t } = useI18n()
const whatsapp = useShopWhatsApp()
const store = useStorefrontSettings()
const emailLink = computed(() => store.value?.email ? 'mailto:' + encodeURIComponent(store.value.email).replace('%40', '@') : '')
const page = computed(() => String(route.params.information))
const prefix = computed(() => 'institutional.' + page.value)
useSeoMeta({
  title: () => t(prefix.value + '.title'),
  description: () => t(prefix.value + '.intro'),
  robots: 'noindex,follow',
})
</script>

<template>
  <main class="institutional-page">
    <div class="street-container institutional-layout">
      <div>
        <NuxtLink to="/" class="institutional-home"><Icon name="ph:arrow-left" aria-hidden="true" />{{ t('navigation.home') }}</NuxtLink>
        <h1>{{ t(prefix + '.title') }}</h1>
      </div>
      <div class="institutional-copy">
        <p>{{ t(prefix + '.intro') }}</p>
        <template v-if="page === 'cookies'">
          <section id="preferences">
            <h2>{{ t('modern.cookiePreferences') }}</h2>
            <p>{{ t('institutional.cookies.preferences') }}</p>
          </section>
          <section>
            <h2>{{ t('institutional.cookies.storageTitle') }}</h2>
            <p>{{ t('institutional.cookies.storage') }}</p>
          </section>
        </template>
        <template v-else-if="page === 'faq'">
          <section>
            <h2>{{ t('institutional.faq.orderTitle') }}</h2>
            <p>{{ t('institutional.faq.order') }}</p>
            <NuxtLink to="/#comment-commander">{{ t('modern.howToOrder') }}</NuxtLink>
          </section>
          <section>
            <h2>{{ t('institutional.faq.helpTitle') }}</h2>
            <NuxtLink :to="storefront.sizing">{{ t('footer.sizing') }}</NuxtLink>
            <NuxtLink :to="storefront.shipping">{{ t('footer.shipping') }}</NuxtLink>
          </section>
        </template>
        <template v-else-if="page === 'contact'">
          <p v-if="store?.name"><strong>{{ store.name }}</strong></p>
          <a v-if="emailLink" :href="emailLink">{{ store?.email }}</a>
          <NuxtLink v-if="whatsapp" :to="whatsapp" external class="institutional-contact">
            <WhatsAppLogo /> {{ t('modern.whatsappContact') }}
          </NuxtLink>
          <p v-if="!emailLink && !whatsapp">{{ t('institutional.contact.pending') }}</p>
        </template>
        <NuxtLink v-else-if="page === 'conditions-de-vente'" :to="storefront.shipping">{{ t('footer.shipping') }}</NuxtLink>
      </div>
    </div>
  </main>
</template>

<style scoped>
.institutional-page { color:#181818; background:white; }
.institutional-layout { display:grid; grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr); gap:clamp(2rem,7vw,6rem); padding-block:clamp(2.5rem,7vw,6rem); }
.institutional-layout h1 { margin-top:.85rem; font:600 clamp(2.25rem,5.5vw,4.75rem)/1.12 var(--street-font-display); letter-spacing:normal; overflow-wrap:anywhere; }
.institutional-home,.institutional-contact { display:inline-flex; align-items:center; min-height:44px; gap:.55rem; }
.institutional-copy { max-width:61ch; line-height:1.6; }
.institutional-copy > p:first-child { font-size:1.1rem; }
.institutional-copy section { border-top:1px solid #eaeaea; padding-top:1rem; scroll-margin-top:11rem; }
.institutional-copy > * + * { margin-top:1.35rem; }
.institutional-copy h2 { font:600 1.3rem/1.15 var(--street-font-display); margin-bottom:.5rem; }
.institutional-copy a { display:flex; align-items:center; min-height:44px; width:fit-content; text-decoration:underline; }
.institutional-copy .institutional-contact { background:#181818; color:white; text-decoration:none; border-radius:8px; padding:.5rem .9rem; }
@media (max-width:700px) { .institutional-layout { grid-template-columns:1fr; } }
</style>
