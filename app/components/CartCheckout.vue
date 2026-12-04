<script setup lang="ts">
import { storefront } from '~/data/storefront'

defineProps<{ compact?: boolean }>()
const { t } = useI18n()
const { isOpen } = useShopCart()
const store = useStorefrontSettings()
</script>

<template>
  <NuxtLink v-if="store?.acceptingOrders" :to="storefront.checkout" class="cart-checkout" @click="isOpen = false">
    {{ t('cart.checkout') }}
    <Icon v-if="!compact" name="ph:arrow-right-bold" aria-hidden="true" />
  </NuxtLink>
  <span v-else class="cart-checkout" aria-disabled="true">{{ t('storeSettings.public.paused') }}</span>
</template>

<style scoped>
.cart-checkout { width:100%; min-height:46px; display:flex; align-items:center; justify-content:center; gap:.55rem; padding:.5rem .65rem; border-radius:.65rem; background:var(--street-action); color:var(--street-on-action); font:750 .83rem/1.2 var(--street-font-body); }
.cart-checkout[aria-disabled] { opacity:.7; }
a.cart-checkout:hover { background:var(--street-action-hover); }
</style>
