<script setup lang="ts">
import type { StudioProduct } from '~~/shared/product-studio'

const props = defineProps<{ name: string; category?: string; price: number | null; promotion: number | null; images?: StudioProduct['product_images'] }>()
const { t } = useI18n()
const cover = computed(() => [...(props.images ?? [])]
  .sort((a,b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
  .find(image => /^\/images\/[\w./-]+$/.test(image.asset_path) && !image.asset_path.includes('..')))
const broken = ref(false)
watch(cover, () => { broken.value = false })
</script>

<template>
  <article class="studio-preview-card">
    <div class="studio-preview-photo">
      <img v-if="cover && !broken" :src="cover.asset_path" :alt="cover.alt_text" @error="broken = true">
      <Icon v-else name="ph:image-square" aria-hidden="true" />
      <span>{{ t('studio.previewBadge') }}</span>
    </div>
    <div class="studio-preview-info">
      <small v-if="category">{{ category }}</small>
      <strong>{{ name.trim() || t('studio.unnamed') }}</strong>
      <span v-if="price === null">{{ t('studio.noPrice') }}</span>
      <div v-else class="studio-preview-prices">
        <del v-if="promotion !== null"><StreetPriceDisplay :amount="price" /></del>
        <StreetPriceDisplay :class="{ 'studio-promotion': promotion !== null }" :amount="promotion ?? price" />
      </div>
    </div>
  </article>
</template>
