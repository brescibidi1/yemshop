import { defineEventHandler, getQuery } from 'h3'
import { categorySearchKey } from '~~/shared/category'
import { inventoryId, inventorySorts } from '~~/shared/admin-inventory'
import { promotionPageSize, promotionPercent, type PromotionProduct, type PromotionResults } from '~~/shared/promotions'
import { presentPromotion, promotionFields, type PromotionRow } from '../../utils/admin-promotions'
import { studioClient, studioError } from '../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event)
  const params = getQuery(event)
  const read = (name: string) => {
    const value = params[name]
    if (value === undefined) return ''
    if (typeof value !== 'string') studioError(400, 'invalidFields')
    return value
  }
  const mode = read('mode')
  const needle = read('q').trim()
  const page = Number(read('page') || '1')
  const category = read('category')
  const state = read('state')
  const visibility = read('visibility')
  const sort = read('sort')
  if ((mode && mode !== 'picker') || needle.length > 100 || !Number.isSafeInteger(page) || page < 1 || page > 10000
    || (category && !inventoryId.test(category)) || !['', 'draft', 'published', 'archived'].includes(state)
    || !['', 'visible', 'private'].includes(visibility) || (sort && !inventorySorts.includes(sort as typeof inventorySorts[number]))) studioError(400, 'invalidFields')

  const stats = { products: 0, average: null as number | null, visible: 0 }
  if (mode === 'picker') {
    const start = (page - 1) * promotionPageSize
    let query = db.from('products').select(promotionFields).order('name').order('id')
    if (needle) query = query.ilike('name', '%' + needle.replace(/[\\%_]/g, '\\$&') + '%')
    const { data, error } = await query.range(start, start + promotionPageSize)
    if (error || !data) studioError(503, 'loadFailed')
    const rows = (data as unknown as PromotionRow[]).map(presentPromotion)
    return { rows: rows.slice(0, promotionPageSize), categories: [], page, more: rows.length > promotionPageSize, stats } satisfies PromotionResults
  }

  const offers: PromotionProduct[] = []
  const batch = 100
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await db.from('products')
      .select(promotionFields + ',discounted:product_variants!product_variants_product_id_fkey()')
      .not('discounted.promotional_price_xof', 'is', null)
      .or('promotional_price_xof.not.is.null,discounted.not.is.null')
      .order('id').range(offset, offset + batch - 1)
    if (error || !data) studioError(503, 'loadFailed')
    offers.push(...(data as unknown as PromotionRow[]).map(presentPromotion).filter(row => row.offers.length))
    if (data.length < batch) break
  }
  const isVisible = (row: typeof offers[number]) => row.publicEligible && row.offers.some(offer => offer.usable)
  const discounted = offers.filter(row => row.publication !== 'archived').flatMap(row => row.offers.filter(offer => offer.usable))
  stats.products = offers.filter(row => row.publication !== 'archived').length
  stats.visible = offers.filter(isVisible).length
  stats.average = discounted.length
    ? discounted.reduce((sum, offer) => sum + promotionPercent(offer.regular, offer.price!), 0) / discounted.length : null
  const categories = [...new Map(offers.map(row => [row.category.id, { id: row.category.id, name: row.category.name }])).values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
  const normalized = categorySearchKey(needle)
  const rows = offers.filter(row => (!category || row.category.id === category) && (!state || row.publication === state)
    && (!visibility || (visibility === 'visible') === isVisible(row))
    && (!normalized || categorySearchKey([row.name, row.reference, row.category.name].join(' ')).includes(normalized)))
  rows.sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'fr')
    if (sort === 'price-asc' || sort === 'price-desc') {
      return (Math.min(...a.offers.map(offer => offer.price!)) - Math.min(...b.offers.map(offer => offer.price!))) * (sort === 'price-asc' ? 1 : -1)
    }
    return Date.parse(b.version) - Date.parse(a.version)
  })
  const start = (page - 1) * promotionPageSize
  return { rows: rows.slice(start, start + promotionPageSize), categories, page, more: start + promotionPageSize < rows.length, stats } satisfies PromotionResults
})
