import { defineEventHandler, getQuery } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { categorySearchKey } from '~~/shared/category'
import { lookLimits, lookState, type LookList } from '~~/shared/looks'
import { lookProductMap, lookQueryPage, orderedProducts, presentLook, readLookRows } from '../../../utils/looks'
import { studioClient, studioError } from '../../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event)
  const { id, q, filter, page } = getQuery(event)
  if (id !== undefined && (typeof id !== 'string' || !inventoryId.test(id))
    || q !== undefined && (typeof q !== 'string' || q.length > 100)
    || filter !== undefined && (typeof filter !== 'string' || !['', 'online', 'hidden', 'attention'].includes(filter))) studioError(400, 'look_invalid')
  const offset = lookQueryPage(page)
  const found = await readLookRows(db, { id })
  const products = await lookProductMap(db, found.flatMap(orderedProducts))
  const rows = found.map(row => presentLook(row, products))
  if (id) {
    if (!rows[0]) studioError(404, 'look_missing')
    return { look: rows[0] }
  }
  const matches = rows.filter(row => {
    const state = lookState(row)
    const wanted = !filter || (filter === 'attention' ? state === 'partial' || state === 'paused' : filter === 'online' ? state === 'partial' || state === 'online' : state === filter)
    return wanted && (!q || categorySearchKey([row.name, ...row.products.map(product => product.name)].join(' ')).includes(categorySearchKey(q)))
  })
  return {
    rows: matches.slice(offset, offset + lookLimits.page), matches: matches.length, total: rows.length,
    visible: rows.filter(row => ['online', 'partial'].includes(lookState(row))).length,
    attention: rows.filter(row => ['paused', 'partial'].includes(lookState(row))).length,
  } satisfies LookList
})
