<script setup lang="ts">
import { storefront } from '~/data/storefront'

defineProps<{ compact?: boolean }>()
const { t } = useI18n()
const { isOpen } = useShopCart()
</script>

<template>
  <NuxtLink :to="storefront.checkout" class="cart-checkout" @click="isOpen = false">
    {{ t('cart.checkout') }}
    <Icon v-if="!compact" name="ph:arrow-right-bold" aria-hidden="true" />
  </NuxtLink>
</template>

<style scoped>
.cart-checkout { width:100%; min-height:46px; display:flex; align-items:center; justify-content:center; gap:.55rem; padding:.5rem .65rem; border-radius:.65rem; background:var(--street-action); color:var(--street-on-action); font:750 .83rem/1.2 var(--street-font-body); }
.cart-checkout:hover { background:var(--street-action-hover); }
</style>
