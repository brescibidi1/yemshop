import type { Piece } from '~/data/lookbook'

export function useShopText() {
  const { t, n } = useI18n()

  return {
    t,
    pieceName: (piece: Piece) => piece.name ?? t(`pieces.${piece.id}.name`),
    pieceDescription: (piece: Piece) => piece.description ?? t(`pieces.${piece.id}.description`),
    pieceAlt: (piece: Piece) => piece.imageAlt ?? t(`pieces.${piece.id}.imageAlt`),
    formatPrice: (amount: number) => t('currency', { amount: n(amount) }),
  }
}
