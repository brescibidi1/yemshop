import { defineEventHandler, getQuery } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { lookLimits, type LookPicker } from '~~/shared/looks'
import { lookQueryPage, presentLookProduct } from '../../../utils/looks'
import { catalogProductFields, type CatalogRow } from '../../../utils/public-catalog'
import { studioClient, studioError } from '../../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event)
  const { q, category, page, facets } = getQuery(event)
  if (q !== undefined && (typeof q !== 'string' || q.length > 100)
    || category && (typeof category !== 'string' || !inventoryId.test(category))) studioError(400, 'look_invalid')
  const offset = lookQueryPage(page)
  let products = db.from('products').select(catalogProductFields).order('name').order('id')
  if (category) products = products.eq('category_id', category)
  if (q?.trim()) {
    const term = q.trim().replace(/[\\%_"]/g, '\\$&')
    products = products.or('name.ilike."%' + term + '%",reference.ilike."%' + term + '%"')
  }
  const [rows, categories] = await Promise.all([
    products.range(offset, offset + lookLimits.page),
    facets === '1' ? db.from('categories').select('id,name').order('name') : null,
  ])
  if (rows.error || categories?.error) studioError(503, 'look_load_failed')
  const mapped = (rows.data as unknown as CatalogRow[]).slice(0, lookLimits.page).map(presentLookProduct)
  return { rows: mapped, more: (rows.data?.length ?? 0) > lookLimits.page, categories: categories?.data ?? [] } satisfies LookPicker
})
