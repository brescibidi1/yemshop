import { defineEventHandler, readBody } from 'h3'
import { createCategory } from '../../utils/categories'
import { studioClient } from '../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  const body = await readBody<{ name?: unknown }>(event)
  const category = await createCategory(db, { name: body?.name })
  return { id: category.id, name: category.name, is_visible: category.is_visible }
})
