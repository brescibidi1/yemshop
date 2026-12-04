<script setup lang="ts">
const { localeProperties } = useI18n()
useHead(() => ({ htmlAttrs: { lang: localeProperties.value.language } }))
const { count, openCart } = useShopCart()
const { refresh } = await useShopCategories()
const route = useRoute()
watch(() => route.path, () => { void refresh() })
function refreshCategories() {
  if (document.visibilityState === 'visible') void refresh()
}
onMounted(() => {
  document.addEventListener('visibilitychange', refreshCategories)
  window.addEventListener('pageshow', refreshCategories)
})
onUnmounted(() => {
  document.removeEventListener('visibilitychange', refreshCategories)
  window.removeEventListener('pageshow', refreshCategories)
})
</script>

<template>
  <div id="top" class="street-objects shop-shell" tabindex="-1">
    <AppHeader :cart-count="count" @open-cart="openCart" />
    <slot />
    <AppFooter />
    <AppCart />
  </div>
</template>

