import { createError, getHeader, setResponseHeader, type H3Event } from 'h3'
import { adminOrigin, privilegedClient, requireAdminSession } from './admin-auth'

export const studioFields = 'id,name,slug,reference,category_id,description,regular_price_xof,promotional_price_xof,publication,availability,stock_quantity,care_instructions,updated_at,product_images!product_images_product_id_fkey(id,asset_path,alt_text,sort_order,is_primary),product_options(id,name,sort_order,values:product_option_values(id,label,sort_order)),product_variants!product_variants_product_id_fkey(id,reference,option_value_ids,regular_price_xof,promotional_price_xof,availability,stock_quantity,is_active),product_specifications(id,label,value,sort_order),product_highlights(id,body,sort_order)'
export const studioCategoryFields = 'id,name,is_visible'

export function studioError(statusCode: number, statusMessage: string): never {
  throw createError({ statusCode, statusMessage })
}

export async function studioClient(event: H3Event, mutation = false) {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  if (mutation && getHeader(event, 'origin') !== adminOrigin(event)) studioError(403, 'invalid_origin')
  await requireAdminSession(event)
  return privilegedClient(event)
}
