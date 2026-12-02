import type { Piece } from '~/data/lookbook'

export function validPrice(price: number) {
  return Number.isSafeInteger(price) && price >= 0
}

export function productDiscount({ price, previousPrice }: Piece) {
  if (!validPrice(price) || previousPrice === undefined || !validPrice(previousPrice) || previousPrice <= price) return
  return { previousPrice, percent: (previousPrice - price) / previousPrice * 100 }
}
