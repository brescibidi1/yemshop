/// <reference types="node" />
import { createHash } from 'node:crypto'
import { defineEventHandler, getQuery } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { productMedia } from '~~/shared/product-media'
import { studioClient, studioError } from '../../../utils/product-studio'
import { boundedMediaBody, optimizeCatalogImage } from '../../../utils/validated-image'

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  const { product, image } = getQuery(event)
  if (typeof product !== 'string' || typeof image !== 'string'
    || !inventoryId.test(product) || !inventoryId.test(image)) studioError(400, 'invalidMedia')
  const id = product.toLowerCase()
  const imageId = image.toLowerCase()
  const { data, error } = await db.from('products').select('publication').eq('id', id).maybeSingle()
  if (error) studioError(503, 'uploadFailed')
  if (!data || data.publication === 'archived') studioError(404, 'invalidMedia')

  const canonical = await optimizeCatalogImage(await boundedMediaBody(event))
  const digest = createHash('sha256').update(canonical).digest('hex')
  const path = id + '/' + imageId + '-' + digest + '.webp'
  const bucket = db.storage.from(productMedia.bucket)
  const upload = await bucket.upload(path, canonical, { contentType: 'image/webp', cacheControl: '0', upsert: false })
  if (upload.error) {
    const existing = await bucket.info(path)
    if (existing.error || !existing.data) studioError(503, 'uploadFailed')
  }
  return { path }
})
