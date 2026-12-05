<script setup lang="ts">
import type { Piece } from '~/data/lookbook'

const props = defineProps<{ piece: Piece; drift: number; heading?: 'h2' | 'h3' }>()
const emit = defineEmits<{ add: [piece: Piece, size: string] }>()
const { t, pieceName, pieceDescription, pieceAlt, formatPrice } = useShopText()
const name = computed(() => pieceName(props.piece))
const description = computed(() => pieceDescription(props.piece))
const sizeLabel = computed(() => t(props.piece.category === 'shirts' ? 'product.size' : 'product.shoeSize'))
const size = ref('')
</script>

<template>
  <article class="piece" data-piece :data-drift="drift" :aria-labelledby="`piece-${piece.id}`">
    <div class="piece-body" data-piece-body>
      <div class="piece-media" data-piece-media>
        <div class="piece-visual" data-piece-visual>
          <img v-if="piece.images[0]" :src="piece.images[0]" :alt="pieceAlt(piece)" width="512" height="512" loading="lazy">
          <img v-if="piece.images[1]" class="piece-detail" :src="piece.images[1]" alt="" aria-hidden="true" width="512" height="512" loading="lazy" data-piece-detail>
        </div>
        <div class="reticle" aria-hidden="true" data-reticle><i /><i /><i /><i /></div>
        <div v-if="piece.reference" class="piece-ticker" aria-hidden="true" data-piece-ticker>
          <div class="ticker-track" data-ticker-track>
            <span v-for="copy in 4" :key="copy">{{ t('product.reference', { name, reference: piece.reference }) }}</span>
          </div>
        </div>
        <span class="piece-price">{{ formatPrice(piece.price) }}</span>
      </div>
      <div class="piece-caption">
        <div>
          <component :is="heading ?? 'h3'" :id="`piece-${piece.id}`" class="piece-title">{{ name }}</component>
          <p v-if="description" class="piece-description">{{ description }}</p>
        </div>
        <form class="piece-order" @submit.prevent="emit('add', piece, size)">
          <div v-if="piece.sizes.length" class="piece-size">
            <select v-model="size" required :aria-label="t('product.sizeLabel', { name, sizeLabel })">
              <option disabled value="">{{ sizeLabel }}</option>
              <option v-for="option in piece.sizes" :key="option" :value="option">{{ option }}</option>
            </select>
            <Icon name="ph:caret-down" class="piece-size-icon" aria-hidden="true" />
          </div>
          <div data-magnet class="magnet">
            <button type="submit" class="buy" data-buy :disabled="piece.sizes.length > 0 && !size" :aria-label="t('product.addLabel', { name })">
              <span data-buy-flash aria-hidden="true" />
              <span class="buy-label">{{ t('product.add') }} <Icon name="ph:plus" aria-hidden="true" /></span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </article>
</template>
