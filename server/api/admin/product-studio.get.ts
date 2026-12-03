import { defineEventHandler, getQuery } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { studioCategoryFields, studioClient, studioError, studioFields } from '../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event)
  const { id } = getQuery(event)
  if (id !== undefined && (typeof id !== 'string' || !inventoryId.test(id))) studioError(404, 'missingProduct')
  const [categories, product] = await Promise.all([
    db.from('categories').select(studioCategoryFields).order('name').order('id'),
    id ? db.from('products').select(studioFields).eq('id', id).maybeSingle() : null,
  ])
  if (categories.error || product?.error) studioError(503, 'loadFailed')
  if (id && !product?.data) studioError(404, 'missingProduct')
  return { categories: categories.data, product: product?.data ?? null }
})
