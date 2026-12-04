import type { Piece } from '~/data/lookbook'

export const facetKeys = ['famille', 'pointure', 'taille', 'couleur', 'disponibilite'] as const
export type FacetKey = typeof facetKeys[number]
export type CatalogFilters = Partial<Record<FacetKey, string>> & { min?: number; max?: number }
export type PriceBounds = { min: number; max: number }

export function priceBounds(pieces: Piece[]): PriceBounds {
  const first = pieces[0]
  if (!first) return { min: 0, max: 0 }
  return pieces.reduce((bounds, piece) => ({
    min: Math.min(bounds.min, piece.price),
    max: Math.max(bounds.max, piece.price),
  }), { min: first.price, max: first.price })
}

export function normalizePrice(filters: CatalogFilters, bounds: PriceBounds): CatalogFilters {
  const min = Math.max(bounds.min, Math.min(bounds.max, filters.min ?? bounds.min))
  const max = Math.max(bounds.min, Math.min(bounds.max, filters.max ?? bounds.max))
  const lower = Math.min(min, max)
  return { ...filters, min: lower > bounds.min ? lower : undefined, max: max < bounds.max ? max : undefined }
}

export function filterCatalog(pieces: Piece[], filters: CatalogFilters) {
  return pieces.filter(piece =>
    (!filters.famille || (piece.categoryId ?? piece.category) === filters.famille)
    && (!filters.pointure || piece.sizes.includes(filters.pointure))
    && (!filters.taille || piece.sizes.includes(filters.taille))
    && (!filters.couleur || piece.colors?.includes(filters.couleur))
    && (!filters.disponibilite || piece.availability === filters.disponibilite)
    && (filters.min === undefined || piece.price >= filters.min)
    && (filters.max === undefined || piece.price <= filters.max))
}

export function orderCatalog(pieces: Piece[], order: string) {
  return order === 'default' ? pieces : [...pieces].sort((a, b) => {
    if (order === 'asc') return a.price - b.price
    if (order === 'desc') return b.price - a.price
    return Date.parse(b.addedAt ?? '') - Date.parse(a.addedAt ?? '')
  })
}

export function paginationItems(page: number, total: number) {
  const numbers = [...new Set([1, 2, page - 1, page, page + 1, total - 1, total])]
    .filter(number => number > 0 && number <= total).sort((a, b) => a - b)
  return numbers.flatMap<number | string>((number, index) => {
    const previous = numbers[index - 1]
    if (previous === undefined || number - previous <= 1) return [number]
    if (number - previous === 2) return [previous + 1, number]
    return ['gap-' + number, number]
  })
}
