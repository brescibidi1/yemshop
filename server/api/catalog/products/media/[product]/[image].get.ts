import { createError, defineEventHandler, getRouterParam, sendRedirect, setResponseHeader } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { productMedia } from '~~/shared/product-media'
import { privilegedClient } from '../../../../../utils/admin-auth'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const product = getRouterParam(event, 'product')
  const image = getRouterParam(event, 'image')
  if (!product || !image || !inventoryId.test(product) || !inventoryId.test(image)) throw createError({ statusCode: 404 })
  const db = privilegedClient(event)
  const { data, error } = await db.from('product_images')
    .select('asset_path,product:products!product_images_product_id_fkey!inner(publication,category:categories!inner(is_visible))')
    .eq('product_id', product).eq('id', image)
    .eq('product.publication', 'published').eq('product.category.is_visible', true).maybeSingle()
  if (error) throw createError({ statusCode: 503 })
  const path = data?.asset_path
  if (!path || !new RegExp('^' + product + '/' + image + '-[a-f0-9]{64}\\.webp$').test(path)) throw createError({ statusCode: 404 })
  const signed = await db.storage.from(productMedia.bucket).createSignedUrl(path, 60)
  if (signed.error || !signed.data) throw createError({ statusCode: 503 })
  setResponseHeader(event, 'Referrer-Policy', 'no-referrer')
  return sendRedirect(event, signed.data.signedUrl, 302)
})
