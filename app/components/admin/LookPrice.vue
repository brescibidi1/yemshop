<script setup lang="ts">
const props = defineProps<{ min: number; max: number }>()
const { t, formatPrice } = useShopText()
const label = computed(() => props.min === props.max ? formatPrice(props.min)
  : t('looks.priceRange', { low: new Intl.NumberFormat('fr-BJ').format(props.min), high: formatPrice(props.max) }))
</script>

<template><span class="look-money">{{ label }}</span></template>
