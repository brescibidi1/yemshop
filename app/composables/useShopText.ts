import type { Piece } from '~/data/lookbook'

export function useShopText() {
  const { t, n } = useI18n()

  return {
    t,
    pieceName: (piece: Piece) => t(`pieces.${piece.id}.name`),
    formatPrice: (amount: number) => t('currency', { amount: n(amount) }),
  }
}
