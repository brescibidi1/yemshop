import { createError, defineEventHandler, readBody } from 'h3'
import { privilegedClient } from '../../utils/admin-auth'
import { publicStoreSettings, readStoreSettings } from '../../utils/store-settings'
import { inventoryId } from '~~/shared/admin-inventory'
import { configuredAvailability } from '~~/shared/product-configuration'
import type { CatalogQuote, CatalogQuoteLine } from '~~/shared/public-catalog'
import { catalogError, catalogQuery, privateCatalogResponse, publicPrices, publicRows } from '../../utils/public-catalog'

function isQuoteLine(line: unknown): line is CatalogQuoteLine {
  if (!line || typeof line !== 'object') return false
  const item = line as Partial<CatalogQuoteLine>
  return typeof item.id === 'string' && inventoryId.test(item.id)
    && (item.variantId === undefined || (typeof item.variantId === 'string' && inventoryId.test(item.variantId)))
    && typeof item.quantity === 'number' && Number.isSafeInteger(item.quantity) && item.quantity > 0 && item.quantity <= 999
}

export default defineEventHandler(async (event): Promise<CatalogQuote> => {
  privateCatalogResponse(event)
  const body = await readBody(event)
  if (!Array.isArray(body?.items) || !body.items.length || body.items.length > 30 || !body.items.every(isQuoteLine)) throw catalogError(400)
  const items: CatalogQuoteLine[] = body.items
  if (new Set(items.map(item => item.id + '/' + (item.variantId ?? ''))).size !== items.length) throw catalogError(400)
  const ids = [...new Set(items.map(item => item.id))]
  const { data, error } = await catalogQuery(event).in('id', ids)
  if (error || !data) throw catalogError(503)
  const found = new Map(publicRows(data).map(row => [row.id, publicPrices(row)]))
  let total = 0
  const prices = items.map(item => {
    const product = found.get(item.id)
    if (!product) throw catalogError(409)
    const variant = product.variants.find(variant => variant.id === item.variantId)
    if ((product.anyOptions && !variant) || (!product.anyOptions && item.variantId)) throw catalogError(409)
    const available = variant?.available ?? configuredAvailability(product.config) !== 'unavailable'
    const stock = variant ? variant.stock : product.config.stock_quantity
    if (!available || (stock !== null && item.quantity > stock)) throw catalogError(409)
    const price = variant?.price ?? product.base.price
    total += price * item.quantity
    return price
  })
  if (!Number.isSafeInteger(total)) throw catalogError(409)
  if (body.reception === undefined) return { prices, total }
  const reception: unknown = body.reception
  if (reception !== 'delivery' && reception !== 'pickup') throw catalogError(400)
  const row = await readStoreSettings(privilegedClient(event)).catch(() => { throw catalogError(503) })
  const settings = row && publicStoreSettings(row)
  if (!settings?.acceptingOrders || !settings[reception].enabled || !settings.whatsapp
    || String(useRuntimeConfig(event).public.catalogPreview) === 'true') {
    throw createError({ statusCode: 422, statusMessage: 'Ordering unavailable' })
  }
  return { prices, total, whatsapp: settings.whatsapp }
})
