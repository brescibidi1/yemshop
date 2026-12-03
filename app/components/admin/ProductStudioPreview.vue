<script setup lang="ts">
import type { Availability } from '~~/shared/product-configuration'
const props = defineProps<{ studio?: boolean; availability?: Availability; name: string; category?: string; price: number | null; promotion: number | null; cover?: { url: string; name: string } }>()
const emit = defineEmits<{ photos: [] }>()
const { t } = useI18n()
const cover = computed(() => props.cover?.url ? props.cover : undefined)
const broken = ref(false)
watch(cover, () => { broken.value = false })
</script>

<template>
  <article class="studio-preview-card" :data-studio-catalog="studio || undefined">
    <div class="studio-preview-photo">
      <img v-if="cover && !broken" :src="cover.url" :alt="name || cover.name" @error="broken = true">
      <div v-else-if="studio" class="studio-preview-empty">
        <Icon name="ph:image-square" aria-hidden="true" />
        <strong>{{ t('studio.shell.emptyPhoto') }}</strong>
        <button type="button" @click="emit('photos')">{{ t('studio.shell.openPhotos') }}<Icon name="ph:arrow-up-right" aria-hidden="true" /></button>
      </div>
      <Icon v-else name="ph:image-square" aria-hidden="true" />
      <span v-if="!studio">{{ t('studio.previewBadge') }}</span>
    </div>
    <div class="studio-preview-info">
      <small v-if="category">{{ category }}</small>
      <strong>{{ name.trim() || t('studio.unnamed') }}</strong>
      <span v-if="price === null">{{ t('studio.noPrice') }}</span>
      <div v-else class="studio-preview-prices">
        <del v-if="promotion !== null"><StreetPriceDisplay :amount="price" /></del>
        <StreetPriceDisplay class="studio-price" :class="{ 'studio-promotion': promotion !== null }" :amount="promotion ?? price" />
      </div>
      <small v-if="studio && availability" class="studio-preview-stock" :data-stock="availability">{{ t('config.availability.' + availability) }}</small>
    </div>
  </article>
</template>
