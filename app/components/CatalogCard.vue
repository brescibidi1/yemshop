<script setup lang="ts">
import type { Piece } from '~/data/lookbook'
import { storefront } from '~/data/storefront'

defineProps<{ piece: Piece; variant?: 'standard' | 'featured' | 'compact' }>()
const { t, pieceName } = useShopText()
</script>

<template>
  <StreetProductCard
    :name="pieceName(piece)"
    :amount="piece.price"
    :image="piece.images[0]!"
    :image-alt="t(`pieces.${piece.id}.imageAlt`)"
    :category="t(`categories.${piece.category}`)"
    :to="`${storefront.products}/${piece.slug}`"
    :action="t('foundation.productAction')"
    :variant="variant"
  />
</template>
