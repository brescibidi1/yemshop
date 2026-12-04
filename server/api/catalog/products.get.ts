import { defineEventHandler } from 'h3'
import { pieces } from '~/data/lookbook'
import { catalogError, catalogQuery, presentCatalogProduct, privateCatalogResponse, publicRows } from '../../utils/public-catalog'

export default defineEventHandler(async event => {
  privateCatalogResponse(event)
  const config = useRuntimeConfig(event)
  if (String(config.public.catalogPreview) === 'true' || (!config.supabaseUrl && !config.supabaseSecretKey)) {
    return { mode: 'preview' as const, products: pieces }
  }
  const products = []
  const batch = 100
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await catalogQuery(event).order('id').range(offset, offset + batch - 1)
    if (error || !data) throw catalogError(503)
    products.push(...publicRows(data).map(presentCatalogProduct))
    if (data.length < batch) return { mode: 'live' as const, products }
  }
})
