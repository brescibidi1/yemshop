import { Buffer } from 'node:buffer'
import { getHeader, getRequestWebStream, type H3Event } from 'h3'
import sharp from 'sharp'
import { productMedia } from '~~/shared/product-media'
import { studioError } from './product-studio'

export async function boundedMediaBody(event: H3Event, limit = productMedia.uploadBytes) {
  if (Number(getHeader(event, 'content-length') ?? 0) > limit) studioError(413, 'imageTooLarge')
  const reader = getRequestWebStream(event)?.getReader()
  if (!reader) studioError(400, 'invalidMedia')
  const chunks: Buffer[] = []
  let size = 0
  try {
    for (;;) {
      const next = await reader.read()
      if (next.done) break
      size += next.value.byteLength
      if (size > limit) {
        await reader.cancel()
        studioError(413, 'imageTooLarge')
      }
      chunks.push(Buffer.from(next.value))
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks, size)
}

export async function optimizeCatalogImage(input: Buffer) {
  let encoded: Buffer
  try {
    const decoder = sharp(input, { failOn: 'warning', limitInputPixels: productMedia.pixels })
    const metadata = await decoder.metadata()
    if ((metadata.pages ?? 1) !== 1 || !['jpeg', 'png', 'webp'].includes(metadata.format ?? '')) studioError(415, 'invalidMedia')
    encoded = await decoder.rotate().resize({
      width: productMedia.dimension, height: productMedia.dimension, fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: Math.round(productMedia.quality * 100) }).toBuffer()
  } catch {
    studioError(415, 'invalidMedia')
  }
  if (encoded.byteLength > productMedia.uploadBytes) studioError(413, 'imageTooLarge')
  return encoded
}
