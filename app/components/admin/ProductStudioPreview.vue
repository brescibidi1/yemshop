<script setup lang="ts">
import type { Availability } from '~~/shared/product-configuration'
import { validPrice } from '~/utils/shopPricing'
const props = defineProps<{ studio?: boolean; readOnly?: boolean; availability?: Availability; name: string; category?: string; price: number | null; promotion: number | null; cover?: { url: string; name: string }; options?: { id: string; name: string; values: string[] }[] }>()
const emit = defineEmits<{ photos: [] }>()
const { t } = useI18n()
const cover = computed(() => props.cover?.url ? props.cover : undefined)
const broken = ref(false)
const hasPhoto = computed(() => Boolean(cover.value && !broken.value))
const promotionLabel = computed(() => {
  const { price, promotion, availability } = props
  if (price === null || promotion === null || availability === 'unavailable'
    || !validPrice(price) || !validPrice(promotion) || promotion >= price) return
  const percent = (price - promotion) / price * 100
  return percent < 1 ? t('catalogCard.smallDiscount') : t('catalogCard.discount',{percent:Math.round(percent)})
})
watch(cover, () => { broken.value = false })
</script>

<template>
  <article class="studio-preview-card" :data-studio-catalog="studio || undefined">
    <div class="studio-preview-photo" :data-empty="!hasPhoto || undefined">
      <img v-if="cover && !broken" :src="cover.url" :alt="name || cover.name" @error="broken = true">
      <div v-else-if="studio" class="studio-preview-empty">
        <Icon name="solar:camera-linear" aria-hidden="true" />
        <strong>{{ t('studio.shell.emptyPhoto') }}</strong>
        <button v-if="!readOnly" type="button" @click="emit('photos')">{{ t('studio.shell.openPhotos') }}</button>
      </div>
      <Icon v-else name="ph:image-square" aria-hidden="true" />
      <StreetProductBadge v-if="studio && hasPhoto && availability === 'unavailable'" class="studio-sale-badge studio-unavailable-badge">{{ t('catalogCard.outOfStock') }}</StreetProductBadge>
      <StreetProductBadge v-else-if="studio && hasPhoto && promotionLabel" class="studio-sale-badge" tone="accent">{{ promotionLabel }}</StreetProductBadge>
      <span v-else-if="!studio">{{ t('studio.previewBadge') }}</span>
    </div>
    <div class="studio-preview-info">
      <small v-if="category">{{ category }}</small>
      <strong>{{ name.trim() || t('studio.unnamed') }}</strong>
      <slot name="prices">
        <span v-if="price === null">{{ t('studio.noPrice') }}</span>
        <div v-else class="studio-preview-prices">
          <del v-if="promotion !== null"><StreetPriceDisplay :amount="price" /></del>
          <StreetPriceDisplay class="studio-price" :class="{ 'studio-promotion': promotion !== null }" :amount="promotion ?? price" />
        </div>
      </slot>
      <small v-if="studio && availability" class="studio-preview-stock" :data-stock="availability">{{ t('config.availability.' + availability) }}</small>
      <dl v-if="studio && options?.length" class="studio-preview-options">
        <div v-for="option in options" :key="option.id">
          <dt>{{ option.name }}</dt><dd>{{ option.values.join(' · ') }}</dd>
        </div>
      </dl>
    </div>
  </article>
</template>
