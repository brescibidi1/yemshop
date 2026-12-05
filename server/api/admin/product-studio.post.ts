import { defineEventHandler, readBody } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { timestampPattern, validPromotion, validXof } from '~~/shared/promotions'
import { validProductReference } from '~~/shared/product-reference'
import { studioSlugPattern } from '~~/shared/product-studio'
import { studioClient, studioError, studioFields } from '../../utils/product-studio'

function field(value: unknown, max: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > max) studioError(400, 'invalidFields')
  return value.trim()
}

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  const body = await readBody<Record<string, unknown>>(event)
  if (!body || typeof body !== 'object' || Array.isArray(body)) studioError(400, 'invalidFields')
  const id = field(body.id, 36)
  const categoryId = field(body.categoryId, 36)
  const name = field(body.name, 200)
  if (body.reference !== undefined && typeof body.reference !== 'string') studioError(400, 'invalidReference')
  const reference = typeof body.reference === 'string' ? body.reference.trim() : ''
  const slug = field(body.slug, 200)
  const price = body.price
  const promotion = body.promotion
  const version = body.version
  if (!inventoryId.test(id) || !inventoryId.test(categoryId) || !studioSlugPattern.test(slug)
    || !validXof(price) || (promotion !== null && !validPromotion(price, promotion))
    || (version !== null && (typeof version !== 'string' || !timestampPattern.test(version) || !Number.isFinite(Date.parse(version))))
    || (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 32000))) studioError(400, 'invalidFields')

  const { data: category, error: categoryError } = await db.from('categories').select('is_visible').eq('id', categoryId).maybeSingle()
  if (categoryError) studioError(503, 'saveFailed')
  if (!category) studioError(400, 'invalidCategory')

  let previousReference: string | undefined
  if (version !== null) {
    const { data: current, error } = await db.from('products').select('publication,reference').eq('id', id).maybeSingle()
    if (error) studioError(503, 'saveFailed')
    if (!current) studioError(404, 'missingProduct')
    previousReference = current.reference
    if (current.publication === 'archived') studioError(409, 'archived')
    if (current.publication === 'published' && !category.is_visible) studioError(409, 'hiddenCategory')
  }

  const changedReference = reference && reference !== previousReference ? reference : undefined
  if (changedReference && !validProductReference(changedReference)) studioError(400, 'invalidReference')
  const fields = {
    category_id: categoryId, name, slug, regular_price_xof: price, promotional_price_xof: promotion,
    ...(changedReference && { reference: changedReference }),
  }
  const description = typeof body.description === 'string' ? body.description.trim().split(/\n\s*\n/).map(value => value.trim()).filter(Boolean) : undefined
  const patch = description ? { ...fields, description: description.length ? description : null } : fields

  const result = version === null
    ? await db.from('products').upsert({ id, ...patch }, { onConflict: 'id', ignoreDuplicates: true }).select(studioFields).maybeSingle()
    : await db.from('products').update(patch).eq('id', id).eq('updated_at', version).neq('publication', 'archived').select(studioFields).maybeSingle()
  if (result.error?.code === '23505') studioError(409, 'duplicateProduct')
  if (result.error?.code === '23503') studioError(409, 'invalidCategory')
  if (result.error) studioError(503, 'saveFailed')
  if (result.data) return result.data
  if (version === null) {
    const { data: prior, error } = await db.from('products').select(studioFields).eq('id', id).maybeSingle()
    if (error) studioError(503, 'saveFailed')
    if (prior?.publication === 'draft' && Object.entries(patch).every(([key, value]) =>
      JSON.stringify(prior[key as keyof typeof prior]) === JSON.stringify(value))) return prior
  }
  studioError(409, 'staleProduct')
})
