<script setup lang="ts">
defineProps<{ amount: number }>()
const { formatPrice } = useShopText()
</script>

<template>
  <span class="street-price">{{ formatPrice(amount) }}</span>
</template>

<style scoped>
.street-price {
  font-family: var(--street-font-body);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
