import type { Piece } from '~/data/lookbook'
import { developmentPieces } from '~/data/development-catalog'

const developmentIds = new Set(developmentPieces.map(piece => piece.id))

export function useShopText() {
  const { t, te, n } = useI18n()

  function developmentText(piece: Piece, field: 'name' | 'description' | 'imageAlt') {
    if (piece.categoryId || !developmentIds.has(piece.id)) return ''
    const key = `pieces.${piece.id}.${field}`
    return te(key) ? t(key) : ''
  }

  function pieceName(piece: Piece) {
    return piece.name?.trim() || developmentText(piece, 'name') || t('publicCatalog.productLabel')
  }

  return {
    t,
    pieceName,
    pieceDescription: (piece: Piece) => piece.description?.trim() || developmentText(piece, 'description'),
    pieceAlt: (piece: Piece) => piece.imageAlt?.trim() || developmentText(piece, 'imageAlt') || pieceName(piece),
    formatPrice: (amount: number) => t('currency', { amount: n(amount) }),
  }
}
