/// <reference types="node" />
import { createHash } from 'node:crypto'
import { defineEventHandler, getHeader, getQuery, getRequestWebStream } from 'h3'
import sharp from 'sharp'
import { inventoryId } from '~~/shared/admin-inventory'
import { productMedia } from '~~/shared/product-media'
import { studioClient, studioError } from '../../../utils/product-studio'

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

  const length = Number(getHeader(event, 'content-length') ?? 0)
  if (length > productMedia.uploadBytes) studioError(413, 'imageTooLarge')
  const reader = getRequestWebStream(event)?.getReader()
  if (!reader) studioError(400, 'invalidMedia')
  const chunks: Buffer[] = []
  let size = 0
  try {
    for (;;) {
      const next = await reader.read()
      if (next.done) break
      size += next.value.byteLength
      if (size > productMedia.uploadBytes) {
        await reader.cancel()
        studioError(413, 'imageTooLarge')
      }
      chunks.push(Buffer.from(next.value))
    }
  } finally {
    reader.releaseLock()
  }

  const input = Buffer.concat(chunks, size)
  const jpeg = input[0] === 255 && input[1] === 216 && input[2] === 255
  const png = input.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
  const webp = input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP'
  if (!jpeg && !png && !webp) studioError(415, 'invalidMedia')

  let canonical: Buffer
  try {
    const decoder = sharp(input, { failOn: 'warning', limitInputPixels: productMedia.pixels })
    const metadata = await decoder.metadata()
    if ((metadata.pages ?? 1) !== 1 || !['jpeg', 'png', 'webp'].includes(metadata.format ?? '')) studioError(415, 'invalidMedia')
    canonical = await decoder.rotate().resize({
      width: productMedia.dimension, height: productMedia.dimension, fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: Math.round(productMedia.quality * 100) }).toBuffer()
  } catch {
    studioError(415, 'invalidMedia')
  }
  if (canonical.byteLength > productMedia.uploadBytes) studioError(413, 'imageTooLarge')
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
