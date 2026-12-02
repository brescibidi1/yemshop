import { cartLineTotal, isCartVariantAvailable } from '~/composables/useShopCart'
import { validPrice } from '~/utils/shopPricing'

export function useCartCheckoutIntent() {
  const { t, pieceName, formatPrice } = useShopText()
  const { lines, subtotal } = useShopCart()
  const makeWhatsAppOrder = useWhatsAppOrder()

  return computed(() => {
    if (lines.value.some(({ piece, size, color }) => !validPrice(piece.price) || !isCartVariantAvailable(piece, size, color ?? ''))) return ''
    const items = lines.value.map(line => {
      const { piece, size, quantity, color } = line
      return t(size || color ? 'whatsapp.lineWithSize' : 'whatsapp.line', {
        name: pieceName(piece), size: [size, color].filter(Boolean).join(' / '),
        quantity, total: formatPrice(cartLineTotal(line)),
      })
    })
    return items.length ? makeWhatsAppOrder([
      t('whatsapp.greeting', { shop: t('brand') }), '', ...items, '',
      t('whatsapp.subtotal', { total: formatPrice(subtotal.value) }), t('whatsapp.question'),
    ]) : ''
  })
}
