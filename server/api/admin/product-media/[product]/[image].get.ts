import { defineEventHandler, getRouterParam, sendRedirect, setResponseHeader } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { productMedia } from '~~/shared/product-media'
import { studioClient, studioError } from '../../../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event)
  const product = getRouterParam(event, 'product')?.toLowerCase()
  const image = getRouterParam(event, 'image')?.toLowerCase()
  if (!product || !image || !inventoryId.test(product) || !inventoryId.test(image)) studioError(404, 'invalidMedia')
  const { data, error } = await db.from('product_images').select('asset_path').eq('product_id', product).eq('id', image).maybeSingle()
  if (error) studioError(503, 'galleryFailed')
  const path = data?.asset_path
  if (!path || !new RegExp('^' + product + '/' + image + '-[a-f0-9]{64}\\.webp$').test(path)) studioError(404, 'invalidMedia')
  const signed = await db.storage.from(productMedia.bucket).createSignedUrl(path, 60)
  if (signed.error || !signed.data) studioError(503, 'galleryFailed')
  setResponseHeader(event, 'Referrer-Policy', 'no-referrer')
  return sendRedirect(event, signed.data.signedUrl, 302)
})
