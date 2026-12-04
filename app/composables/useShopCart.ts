import type { Piece } from '~/data/lookbook'
import { productDiscount, validPrice } from '~/utils/shopPricing'

export interface CartLine { piece: Piece; size: string; quantity: number; color?: string; variantId?: string }

export function cartLineKey({ piece, size, color, variantId }: CartLine) {
  return JSON.stringify(variantId ? [piece.id, variantId] : [piece.id, size, color ?? ''])
}

export function isCartVariantAvailable(piece: Piece, size: string, color: string, variantId?: string) {
  if (piece.variants) return piece.availability !== 'unavailable' && piece.variants.some(variant => variant.id === variantId && variant.available)
  if (variantId) return false
  return piece.availability !== 'unavailable'
    && (piece.sizes.length ? piece.sizes.includes(size) && !piece.unavailableSizes?.includes(size) : !size)
    && (piece.colors?.length ? piece.colors.includes(color) && !piece.unavailableColors?.includes(color) : !color)
}

export function cartLineVariant(line: CartLine) {
  return line.piece.variants?.find(variant => variant.id === line.variantId)
}

export function cartLinePricing(line: CartLine) { return cartLineVariant(line) ?? line.piece }

export function cartLineTotal(line: CartLine) {
  const { price } = cartLinePricing(line)
  return validPrice(price) ? price * line.quantity : 0
}

export function cartTotals(lines: readonly CartLine[]) {
  return lines.reduce((totals, line) => {
    const pricing = cartLinePricing(line)
    const discount = productDiscount(pricing)
    totals.count += line.quantity
    totals.subtotal += cartLineTotal(line)
    if (discount) totals.savings += (discount.previousPrice - pricing.price) * line.quantity
    return totals
  }, { count: 0, subtotal: 0, savings: 0 })
}

export function useShopCart() {
  const lines = useState<CartLine[]>('shop-cart-lines', () => [])
  const isOpen = useState('shop-cart-open', () => false)
  const hasChanged = useState('shop-cart-changed', () => false)
  const ready = useState('shop-cart-ready', () => false)
  const totals = computed(() => cartTotals(lines.value))
  const count = computed(() => totals.value.count)
  const subtotal = computed(() => totals.value.subtotal)
  const savings = computed(() => totals.value.savings)

  function add(piece: Piece, size: string, quantity = 1, color = '', variantId?: string) {
    if (!isCartVariantAvailable(piece, size, color, variantId) || !validPrice(piece.price)) return
    if (!Number.isSafeInteger(quantity) || quantity < 1) return
    const entry = { piece, size, quantity, color, variantId }
    const line = lines.value.find(item => cartLineKey(item) === cartLineKey(entry))
    if (line) {
      if (!Number.isSafeInteger(line.quantity + quantity)) return
      line.quantity += quantity
    } else lines.value.push(entry)
    hasChanged.value = true
  }

  function replaceVariant(line: CartLine, size: string, color: string, variantId?: string) {
    if (!lines.value.includes(line) || !isCartVariantAvailable(line.piece, size, color, variantId) || !validPrice(line.piece.price)) return false
    const replacement = { ...line, size, color, variantId }
    const match = lines.value.find(item => item !== line && cartLineKey(item) === cartLineKey(replacement))
    if (match && !Number.isSafeInteger(match.quantity + line.quantity)) return false
    lines.value = match
      ? lines.value.filter(item => item !== line).map(item => item === match ? { ...replacement, quantity: item.quantity + line.quantity } : item)
      : lines.value.map(item => item === line ? replacement : item)
    hasChanged.value = true
    return true
  }

  function removeOne(line: CartLine) {
    if (!lines.value.includes(line)) return
    if (line.quantity > 1) line.quantity--
    else removeLine(line)
    hasChanged.value = true
  }

  function removeLine(line: CartLine) {
    lines.value = lines.value.filter(item => item !== line)
    hasChanged.value = true
  }

  function openCart() { isOpen.value = true }

  return { lines, isOpen, hasChanged, ready, count, subtotal, savings, add, replaceVariant, removeOne, removeLine, openCart }
}
