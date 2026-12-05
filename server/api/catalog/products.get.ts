import { defineEventHandler } from 'h3'
import { privilegedClient } from '../../utils/admin-auth'
import { orderedProducts, readLookRows } from '../../utils/looks'
import type { PublicLook } from '~~/shared/looks'
import { pieces } from '~/data/lookbook'
import { catalogError, catalogQuery, presentCatalogProduct, privateCatalogResponse, publicRows } from '../../utils/public-catalog'

export default defineEventHandler(async event => {
  privateCatalogResponse(event)
  const config = useRuntimeConfig(event)
  if (String(config.public.catalogPreview) === 'true' || (!config.supabaseUrl && !config.supabaseSecretKey)) {
    return { mode: 'preview' as const, products: pieces, looks: [] as PublicLook[], looksStatus: 'ready' as const }
  }
  const products = []
  const batch = 100
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await catalogQuery(event).order('id').range(offset, offset + batch - 1)
    if (error || !data) throw catalogError(503)
    products.push(...publicRows(data).map(presentCatalogProduct))
    if (data.length < batch) break
  }
  const eligible = new Set(products.filter(product => product.availability !== 'unavailable').map(product => product.id))
  try {
    const rows = await readLookRows(privilegedClient(event), { publicOnly: true })
    const looks = rows.filter(row => row.is_visible).flatMap(row => {
      const productIds = orderedProducts(row).filter(id => eligible.has(id))
      return productIds.length < 2 ? [] : [{ id: row.id, name: row.name, description: row.description, productIds }]
    })
    return { mode: 'live' as const, products, looks, looksStatus: 'ready' as const }
  } catch (cause) {
    if (!(cause instanceof Error) || !('statusMessage' in cause) || cause.statusMessage !== 'look_load_failed') {
      console.error('Unable to prepare storefront looks', cause instanceof Error ? cause.name : 'unknown error')
    }
    return { mode: 'live' as const, products, looks: [] as PublicLook[], looksStatus: 'unavailable' as const }
  }
})
