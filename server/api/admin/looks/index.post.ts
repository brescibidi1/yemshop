import { defineEventHandler, getHeader, readBody } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { lookLimits, type LookInput } from '~~/shared/looks'
import { lookProductMap, orderedProducts, presentLook, readLookRows } from '../../../utils/looks'
import { studioClient, studioError } from '../../../utils/product-studio'

const uuid = (value: unknown): value is string => typeof value === 'string' && inventoryId.test(value)
const keys = new Set(['id', 'revision', 'name', 'description', 'order', 'visible', 'productIds', 'remove'])

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  if (Number(getHeader(event, 'content-length')) > 8000) studioError(413, 'look_invalid')
  const input = await readBody<Partial<LookInput> & { remove?: unknown }>(event)
  if (!input || typeof input !== 'object' || Object.keys(input).some(key => !keys.has(key))
    || !uuid(input.id) || (input.revision !== null && !uuid(input.revision))
    || (input.remove !== undefined && typeof input.remove !== 'boolean')) studioError(400, 'look_invalid')
  const remove = input.remove === true
  if (remove) {
    if (!input.revision) studioError(400, 'look_invalid')
  } else if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > lookLimits.name
    || typeof input.description !== 'string' || input.description.length > lookLimits.description
    || typeof input.order !== 'number' || !Number.isInteger(input.order) || input.order < 0 || input.order > lookLimits.order
    || typeof input.visible !== 'boolean' || !Array.isArray(input.productIds) || input.productIds.length > lookLimits.products
    || !input.productIds.every(uuid) || new Set(input.productIds.map(id => id.toLowerCase())).size !== input.productIds.length) studioError(400, 'look_invalid')

  const productIds = remove ? [] : input.productIds!.map(id => id.toLowerCase())
  if (!remove && input.visible) {
    const products = await lookProductMap(db, productIds)
    if (productIds.length < 2 || productIds.some(id => products.get(id)?.eligibility !== 'eligible')) studioError(422, 'look_not_publishable')
  }
  const { data, error } = await db.rpc('admin_write_look', {
    target: input.id, expected: input.revision, remove_look: remove,
    look_name: remove ? '' : input.name!.trim(), look_description: remove ? '' : input.description!.trim(),
    look_order: remove ? 0 : input.order, show_look: remove ? false : input.visible, product_ids: productIds,
  })
  if (error) {
    if (error.message === 'look_conflict' || error.code === '23505') studioError(409, 'look_conflict')
    if (['look_invalid_product', 'look_not_publishable'].includes(error.message)) studioError(422, error.message)
    if (error.message === 'look_invalid') studioError(400, 'look_invalid')
    studioError(503, 'look_save_failed')
  }
  if (remove) return { look: null }
  const [saved] = await readLookRows(db, { id: data as string })
  if (!saved) studioError(409, 'look_conflict')
  return { look: presentLook(saved, await lookProductMap(db, orderedProducts(saved))) }
})
