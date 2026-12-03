<script setup lang="ts">
import { configuredAvailability, configuredPrice, variantLabel, type ProductConfiguration } from '~~/shared/product-configuration'
defineProps<{ configuration: ProductConfiguration; price: number | null; promo: number | null; photos?: { id: string; url: string; name: string }[] }>()
const { t } = useI18n()
</script>
<template>
  <div class="config-overview">
    <p><strong>{{ t('config.availabilityLabel') }}</strong> · {{ t('config.availability.' + configuredAvailability(configuration)) }}</p>
    <div v-if="photos?.length" class="config-preview-photos">
      <img v-for="photo in photos.filter(image => image.url)" :key="photo.id" :src="photo.url" :alt="photo.name" loading="lazy">
    </div>
    <dl v-if="configuration.options.length">
      <template v-for="option in configuration.options" :key="option.id">
        <dt>{{ option.name }}</dt><dd>{{ option.values.map(value => value.label).join(', ') }}</dd>
      </template>
    </dl>
    <ul v-if="configuration.variants.length">
      <li v-for="variant in configuration.variants" :key="variant.id">
        {{ variantLabel(configuration.options,variant) }} · {{ t('config.availability.' + configuredAvailability(configuration,variant)) }}
        <StreetPriceDisplay v-if="price !== null" :amount="configuredPrice(price,promo,variant).promo ?? configuredPrice(price,promo,variant).regular" />
      </li>
    </ul>
    <dl v-if="configuration.specifications.length">
      <template v-for="item in configuration.specifications" :key="item.id"><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></template>
    </dl>
    <ul v-if="configuration.highlights.length"><li v-for="item in configuration.highlights" :key="item.id">{{ item.body }}</li></ul>
  </div>
</template>
<style scoped>
.config-preview-photos { display:flex; flex-wrap:wrap; gap:4px; }
.config-preview-photos img { width:48px; aspect-ratio:1; object-fit:cover; border-radius:5px; }
</style>
