import type { PublicLook } from '~~/shared/looks'
import type { Piece } from '~/data/lookbook'
import type { PublicCategory } from '~~/shared/category'

export function pieceMatchesCategory(piece: Piece, category: PublicCategory) {
  return piece.categoryId ? piece.categoryId === category.id : piece.category === category.previewKey
}

export function isCatalogRequestPending(data: unknown, status: 'idle' | 'pending' | 'success' | 'error') {
  return data == null && (status === 'idle' || status === 'pending')
}

export function useCatalogRetry(...requests: (() => Promise<void> | undefined)[]) {
  const retrying = ref(false)
  async function retry() {
    if (retrying.value) return
    retrying.value = true
    try { await Promise.all(requests.map(request => request())) }
    finally { retrying.value = false }
  }
  return { retrying, retry }
}

export function useShopCatalog() {
  return useFetch<{ mode: 'preview' | 'live'; products: Piece[]; looks: PublicLook[]; looksStatus: 'ready' | 'unavailable' }>('/api/catalog/products', {
    key: 'public-products', deep: false, dedupe: 'defer',
  })
}
