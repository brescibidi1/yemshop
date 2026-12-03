import { defineEventHandler, getHeader, readBody } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { productMedia, type GalleryResult } from '~~/shared/product-media'
import { studioClient, studioError } from '../../../utils/product-studio'

function uuid(value: unknown): value is string {
  return typeof value === 'string' && inventoryId.test(value)
}

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  if (Number(getHeader(event, 'content-length')) > 12000) studioError(413, 'invalidMedia')
  const body = await readBody(event)
  if (!body || !uuid(body.product) || typeof body.version !== 'string' || body.version.length > 40
    || !Number.isFinite(Date.parse(body.version)) || !Array.isArray(body.images) || body.images.length > productMedia.count
    || (body.cover !== null && !uuid(body.cover))) studioError(400, 'invalidMedia')
  const gallery = body.images.map((entry: { id?: unknown; path?: unknown } | null) => {
    if (!entry || !uuid(entry.id) || typeof entry.path !== 'string' || !entry.path || entry.path.length > 1024) studioError(400, 'invalidMedia')
    return { id: entry.id.toLowerCase(), path: entry.path }
  })
  const { data, error } = await db.rpc('admin_save_product_gallery', {
    product: body.product, expected: body.version, gallery, cover: body.cover?.toLowerCase() ?? null,
  })
  if (error?.message === 'gallery_conflict') studioError(409, 'galleryConflict')
  if (error?.code === 'P0001') studioError(409, 'invalidMedia')
  if (error || !data) studioError(503, 'galleryFailed')
  return data as GalleryResult
})
