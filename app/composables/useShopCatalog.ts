import type { PublicLook } from '~~/shared/looks'
import type { Piece } from '~/data/lookbook'
import type { PublicCategory } from '~~/shared/category'

export function pieceMatchesCategory(piece: Piece, category: PublicCategory) {
  return piece.categoryId ? piece.categoryId === category.id : piece.category === category.previewKey
}

export function useShopCatalog() {
  return useFetch<{ mode: 'preview' | 'live'; products: Piece[]; looks: PublicLook[] }>('/api/catalog/products', {
    key: 'public-products', deep: false, dedupe: 'defer',
  })
}
