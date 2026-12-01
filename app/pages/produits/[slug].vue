<script setup lang="ts">
import { pieces } from '~/data/lookbook'
import { shopCategories, storefront } from '~/data/storefront'

definePageMeta({
  key: route => route.path,
  validate: route => pieces.some(piece => piece.slug === route.params.slug),
})

const route = useRoute()
const { t, pieceName } = useShopText()
const piece = pieces.find(entry => entry.slug === route.params.slug)!
const category = shopCategories.find(entry => entry.id === piece.category)!
const description = t(`pieces.${piece.id}.description`)
const name = pieceName(piece)
const related = pieces.filter(entry => entry.category === piece.category && entry.id !== piece.id)
const size = ref('')
const quantity = ref(1)
const gallery = useTemplateRef<HTMLElement>('gallery')
const selected = ref(0)
const error = ref(false)
const { add, openCart } = useShopCart()
useSeoMeta({ title: name + ' — YEM/SHOP', description, ogTitle: name, ogDescription: description, ogImage: piece.images[0] })

function order() {
  error.value = piece.sizes.length > 0 && !piece.sizes.includes(size.value)
  if (error.value) return
  add(piece, size.value, quantity.value)
  openCart()
}

function showPhoto(index: number) {
  selected.value = index
  const rail = gallery.value
  rail?.scrollTo({ left: index * rail.clientWidth })
}
</script>

<template>
  <main class="street-container storefront-section">
    <nav class="shop-breadcrumb" :aria-label="t('shop.breadcrumb')">
      <StreetTextLink :to="storefront.collections">{{ t('footer.collections') }}</StreetTextLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <StreetTextLink :to="category.path">{{ t(category.label) }}</StreetTextLink>
    </nav>
    <div class="shop-product">
      <div>
        <div ref="gallery" class="shop-gallery" tabindex="0" :aria-label="t('shop.gallery')" @scroll.passive="gallery && (selected = Math.round(gallery.scrollLeft / gallery.clientWidth))">
          <img v-for="(image, index) in piece.images" :key="image" :src="image" :alt="t(index ? 'shop.detailPhoto' : `pieces.${piece.id}.imageAlt`, { name })" width="512" height="512" :loading="index ? 'lazy' : 'eager'">
        </div>
        <div class="shop-photo-actions">
          <StreetButton v-for="(image, index) in piece.images" :key="image" size="small" :variant="selected === index ? 'primary' : 'outline'" :aria-pressed="selected === index" @click="showPhoto(index)">{{ t('shop.photo', { number: index + 1 }) }}</StreetButton>
        </div>
      </div>
      <div class="shop-product-copy">
        <p class="street-label street-muted">{{ piece.reference }}</p>
        <h1 class="street-h1">{{ name }}</h1>
        <StreetPriceDisplay :amount="piece.price" class="street-body-large" />
        <p>{{ description }}</p>
        <StreetAvailabilityIndicator state="confirm" />
        <form class="shop-product-form" @submit.prevent="order">
          <StreetSizeSelector v-if="piece.sizes.length" v-model="size" :options="piece.sizes.map(value => ({ value }))" :label="t(piece.category === 'shirts' ? 'product.size' : 'product.shoeSize')" :error="error && !size ? t('shop.chooseSize') : undefined" />
          <StreetTextLink v-if="piece.sizes.length" :to="storefront.sizing">{{ t('footer.sizing') }}</StreetTextLink>
          <StreetQuantityStepper v-model="quantity" :label="t('foundation.fields.quantity')" />
          <StreetButton type="submit" variant="accent" icon="ph:shopping-bag">{{ t('shop.addToCart') }}</StreetButton>
        </form>
        <p class="street-body-small street-muted">{{ t('shop.confirmation') }}</p>
        <StreetTextLink :to="storefront.shipping">{{ t('footer.shipping') }}</StreetTextLink>
      </div>
    </div>
    <section v-if="related.length" class="storefront-section">
      <h2 class="street-h2">{{ t('shop.related') }}</h2>
      <div class="shop-product-grid"><CatalogCard v-for="entry in related" :key="entry.id" :piece="entry" /></div>
    </section>
    <StreetTextLink v-else :to="category.path" class="shop-return">{{ t('shop.backCategory') }}</StreetTextLink>
  </main>
</template>
