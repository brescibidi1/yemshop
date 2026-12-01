<script setup lang="ts">
import { pieces } from '~/data/lookbook'
import { shopCategories, storefront } from '~/data/storefront'

definePageMeta({ validate: route => !route.params.categorie || shopCategories.some(item => item.path === `${storefront.collections}/${route.params.categorie}`) })
const { t } = useI18n()
const route = useRoute()
const category = computed(() => shopCategories.find(item => item.path === route.path.replace(/\/$/, '')))
const title = computed(() => t(category.value?.label ?? 'collections.title'))
const description = computed(() => t(category.value ? `navigation.collectionDescriptions.${category.value.id}` : 'collections.description'))
useSeoMeta({ title: () => t('collections.seoTitle', { category: title.value }), description, ogDescription: description })

const source = computed(() => category.value ? pieces.filter(piece => piece.category === category.value?.id) : pieces)
const sizes = computed(() => [...new Set(source.value.flatMap(piece => piece.sizes))].map(size => ({ value: size, label: size })))
const priceOptions = ['under', 'over'].map(value => ({ value, label: t(`shop.priceOptions.${value}`) }))
const sortOptions = ['default', 'asc', 'desc'].map(value => ({ value, label: t(`shop.sortOptions.${value}`) }))
const price = computed(() => route.query.prix === 'under' || route.query.prix === 'over' ? route.query.prix : '')
const size = computed(() => typeof route.query.taille === 'string' && sizes.value.some(option => option.value === route.query.taille) ? route.query.taille : '')
const sort = computed(() => route.query.tri === 'asc' || route.query.tri === 'desc' ? route.query.tri : 'default')
const drawer = ref(false)
const filters = computed(() => [
  { key: 'prix', label: t('shop.priceFilter'), value: price.value, options: [{ value: '', label: t('shop.allPrices') }, ...priceOptions] },
  ...(sizes.value.length ? [{ key: 'taille', label: t('shop.sizeFilter'), value: size.value, options: [{ value: '', label: t('shop.allSizes') }, ...sizes.value] }] : []),
  { key: 'tri', label: t('shop.sort'), value: sort.value, options: sortOptions },
])
const results = computed(() => {
  const matches = source.value.filter(piece => (!size.value || piece.sizes.includes(size.value))
    && (!price.value || (price.value === 'under' ? piece.price < 15000 : piece.price >= 15000)))
  return sort.value === 'default' ? matches : matches.sort((a, b) => sort.value === 'asc' ? a.price - b.price : b.price - a.price)
})
function change(key: string, value?: string) {
  return navigateTo({ path: route.path, query: { ...route.query, [key]: value === 'default' ? undefined : value || undefined } }, { replace: true })
}
</script>

<template>
  <main class="street-container storefront-section">
    <div class="shop-collection-intro">
      <h1 class="street-h1">{{ title }}</h1>
      <p class="street-body-large">{{ description }}</p>
    </div>
    <nav id="categories" class="shop-category-links" data-collection-anchor :aria-label="t('collections.navigation')">
      <NuxtLink :to="storefront.collections">{{ t('navigation.allPieces') }}</NuxtLink>
      <NuxtLink v-for="entry in shopCategories" :key="entry.id" :to="entry.path">{{ t(entry.label) }}</NuxtLink>
    </nav>
    <div class="shop-filter-mobile"><StreetButton variant="outline" icon="ph:sliders-horizontal" aria-haspopup="dialog" @click="drawer = true">{{ t('shop.filters') }}</StreetButton></div>
    <div class="shop-filter-desktop">
      <StreetSelect v-for="filter in filters" :key="filter.key" :label="filter.label" :options="filter.options" :model-value="filter.value" @update:model-value="change(filter.key, $event)" />
    </div>
    <StreetDrawer v-model="drawer" :title="t('shop.filters')">
      <div class="shop-filter-drawer">
        <StreetSelect v-for="filter in filters" :key="filter.key" :label="filter.label" :options="filter.options" :model-value="filter.value" @update:model-value="change(filter.key, $event)" />
      </div>
      <template #actions><StreetButton @click="drawer = false">{{ t('shop.showResults') }}</StreetButton></template>
    </StreetDrawer>
    <div class="shop-section-heading shop-results">
      <p role="status">{{ t('collections.count', results.length) }}</p>
      <StreetTextLink v-if="price || size || sort !== 'default'" :to="route.path">{{ t('shop.reset') }}</StreetTextLink>
    </div>
    <div v-if="results.length" class="shop-product-grid">
      <CatalogCard v-for="piece in results" :key="piece.id" :piece="piece" />
    </div>
    <StreetEmptyState v-else icon="ph:magnifying-glass" :title="t('collections.empty')" :description="source.length ? t('shop.emptyFilters') : undefined">
      <StreetTextLink :to="source.length ? route.path : storefront.collections">{{ t(source.length ? 'shop.reset' : 'navigation.allPieces') }}</StreetTextLink>
    </StreetEmptyState>
  </main>
</template>
