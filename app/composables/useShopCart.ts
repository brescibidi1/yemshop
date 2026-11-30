import type { Piece } from '~/data/lookbook'

interface CartLine { piece: Piece; size: string; quantity: number }

export function useShopCart() {
  const lines = useState<CartLine[]>('shop-cart-lines', () => [])
  const isOpen = useState('shop-cart-open', () => false)
  const hasChanged = useState('shop-cart-changed', () => false)
  const count = computed(() => lines.value.reduce((sum, line) => sum + line.quantity, 0))
  const subtotal = computed(() => lines.value.reduce((sum, line) => sum + line.piece.price * line.quantity, 0))

  function add(piece: Piece, size: string) {
    if (piece.sizes.length && !piece.sizes.includes(size)) return
    const line = lines.value.find(item => item.piece.id === piece.id && item.size === size)
    if (line) line.quantity++
    else lines.value.push({ piece, size, quantity: 1 })
    hasChanged.value = true
  }

  function removeOne(line: CartLine) {
    if (line.quantity > 1) line.quantity--
    else lines.value = lines.value.filter(item => item !== line)
    hasChanged.value = true
  }

  function openCart() { isOpen.value = true }

  return { lines, isOpen, hasChanged, count, subtotal, add, removeOne, openCart }
}
