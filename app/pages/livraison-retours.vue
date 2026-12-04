<script setup lang="ts">
const { t } = useI18n()
const whatsappUrl = useShopWhatsApp()
const store = useStorefrontSettings()

useSeoMeta({
  title: () => t('information.shipping.seoTitle'),
  description: () => t('information.shipping.intro'),
})
</script>

<template>
  <main class="shop-info">
    <div class="shell shop-info-layout">
      <h1>{{ t('information.shipping.title') }}</h1>
      <div class="shop-info-body">
        <p class="shop-info-intro">{{ t('information.shipping.intro') }}</p>
        <section v-if="store?.delivery.enabled" id="livraison" class="shop-info-section scroll-mt-44">
          <h2>{{ t('information.shipping.deliveryTitle') }}</h2>
          <p class="fulfillment-copy">{{ store.delivery.information || t('storeSettings.public.deliveryConfirmation') }}</p>
        </section>
        <section v-if="store?.pickup.enabled" id="retrait" class="shop-info-section scroll-mt-44">
          <h2>{{ t('storeSettings.pickup') }}</h2>
          <p class="fulfillment-copy">{{ store.pickup.information || t('storeSettings.public.pickupConfirmation') }}</p>
        </section>
        <section id="retours" class="shop-info-section scroll-mt-44">
          <h2>{{ t('information.shipping.returnsTitle') }}</h2>
          <p>{{ t('information.shipping.returns') }}</p>
        </section>
        <a v-if="whatsappUrl" :href="whatsappUrl" target="_blank" rel="noopener noreferrer" class="shop-info-contact">
          {{ t('information.shipping.contact') }}
          <WhatsAppLogo />
        </a>
      </div>
    </div>
  </main>
</template>

<style scoped>
.fulfillment-copy { white-space:pre-line; overflow-wrap:anywhere; }
</style>
