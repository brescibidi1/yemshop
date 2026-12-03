import { defineEventHandler, readBody } from 'h3'
import { studioSlug } from '~~/shared/product-studio'
import { studioCategoryFields, studioClient, studioError } from '../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  const body = await readBody<{ name?: unknown }>(event)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const slug = studioSlug(name)
  if (!slug || name.length > 150) studioError(400, 'invalidCategory')
  const { data, error } = await db.from('categories').insert({ name, slug }).select(studioCategoryFields).single()
  if (error?.code === '23505') studioError(409, 'duplicateCategory')
  if (error || !data) studioError(503, 'categoryFailed')
  return data
})
