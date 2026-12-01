<script setup lang="ts">
const { localeProperties } = useI18n()
useHead(() => ({ htmlAttrs: { lang: localeProperties.value.language } }))
const { count, openCart } = useShopCart()
</script>

<template>
  <div id="top" class="street-objects shop-shell" tabindex="-1">
    <AppHeader :cart-count="count" @open-cart="openCart" />
    <slot />
    <AppFooter />
    <AppCart />
  </div>
</template>

