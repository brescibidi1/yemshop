import type { Piece } from '~/data/lookbook'
import { cartLineKey, type CartLine } from '~/composables/useShopCart'

export default defineNuxtPlugin((nuxtApp) => {
  const { lines, ready } = useShopCart()
  const { data: catalog } = useNuxtData<{ mode: 'preview' | 'live'; products: Piece[] }>('public-products')
  const key = 'yem-shop:cart:v1'

  function refresh() {
    if (catalog.value) void refreshNuxtData('public-products')
  }

  nuxtApp.hooks.hookOnce('app:suspense:resolve', () => {
    window.addEventListener('focus', refresh)
    nuxtApp.hooks.hook('page:finish', refresh)
    watch(catalog, value => {
      if (!value) return
      const products = new Map(value.products.map(piece => [piece.id, piece]))
      if (!ready.value) {
        try {
          const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
          if (Array.isArray(stored)) {
            const restored = new Map<string, CartLine>()
            for (const item of stored) {
              if (!item || typeof item.size !== 'string' || typeof item.color !== 'string'
                || !Number.isSafeInteger(item.quantity) || item.quantity < 1) continue
              const piece = products.get(item.id)
              if (!piece) continue
              const line: CartLine = {
                piece, size: item.size, color: item.color, quantity: item.quantity,
                variantId: typeof item.variantId === 'string' ? item.variantId : undefined,
              }
              restored.set(cartLineKey(line), line)
            }
            lines.value = [...restored.values()]
          }
        } catch {
          // The cart also works when browser storage is unavailable.
        }
        ready.value = true
        return
      }
      for (const line of lines.value) {
        const latest = products.get(line.piece.id)
        if (latest) line.piece = latest
        else if (line.piece.availability !== 'unavailable') line.piece = { ...line.piece, availability: 'unavailable' }
      }
    }, { immediate: true, flush: 'sync' })

    watch(lines, value => {
      if (!ready.value) return
      try {
        localStorage.setItem(key, JSON.stringify(value.map(({ piece, size, color, quantity, variantId }) => ({
          id: piece.id, size, color: color ?? '', quantity, variantId,
        }))))
      } catch {
        // Keep the cart usable for the current session.
      }
    }, { deep: true, flush: 'sync' })
  })
})
