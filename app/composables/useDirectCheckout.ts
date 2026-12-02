import type { CartLine } from '~/composables/useShopCart'

export function useDirectCheckout() {
  return useState<CartLine | null>('checkout-direct-product', () => null)
}
