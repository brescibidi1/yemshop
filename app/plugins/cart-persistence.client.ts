import { pieces } from '~/data/lookbook'
import { cartLineKey, type CartLine } from '~/composables/useShopCart'

export default defineNuxtPlugin((nuxtApp) => {
  const { lines, ready } = useShopCart()
  const key = 'yem-shop:cart:v1'

  nuxtApp.hooks.hookOnce('app:suspense:resolve', () => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (Array.isArray(stored)) {
        const restored = new Map<string, CartLine>()
        for (const item of stored) {
          if (!item || typeof item.size !== 'string' || typeof item.color !== 'string'
            || !Number.isSafeInteger(item.quantity) || item.quantity < 1) continue
          const piece = pieces.find(entry => entry.id === item.id)
          if (!piece || !Number.isSafeInteger(piece.price) || piece.price < 0) continue
          const line = { piece, size: item.size, color: item.color, quantity: item.quantity }
          restored.set(cartLineKey(line), line)
        }
        lines.value = [...restored.values()]
      }
    } catch {
      // The cart also works when browser storage is unavailable.
    }
    ready.value = true
    watch(lines, value => {
      try {
        localStorage.setItem(key, JSON.stringify(value.map(({ piece, size, color, quantity }) => ({
          id: piece.id, size, color: color ?? '', quantity,
        }))))
      } catch {
        // Keep the cart usable for the current session.
      }
    }, { deep: true, flush: 'sync' })
  })
})
