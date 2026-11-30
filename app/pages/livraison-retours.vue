<script setup lang="ts">
const { t } = useI18n()
const whatsappUrl = useShopWhatsApp()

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
        <section class="shop-info-section">
          <h2>{{ t('information.shipping.deliveryTitle') }}</h2>
          <p>{{ t('information.shipping.delivery') }}</p>
        </section>
        <section class="shop-info-section">
          <h2>{{ t('information.shipping.returnsTitle') }}</h2>
          <p>{{ t('information.shipping.returns') }}</p>
        </section>
        <a v-if="whatsappUrl" :href="whatsappUrl" target="_blank" rel="noopener noreferrer" class="shop-info-contact">
          {{ t('information.shipping.contact') }}
          <Icon name="lucide:arrow-up-right" aria-hidden="true" />
        </a>
      </div>
    </div>
  </main>
</template>
