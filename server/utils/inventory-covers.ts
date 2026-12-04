import type { InventoryProduct } from '~~/shared/admin-inventory'
import { studioImageUrl } from '~~/shared/product-media'
import type { privilegedClient } from './admin-auth'

export async function resolveInventoryCovers(db: ReturnType<typeof privilegedClient>, products: InventoryProduct[]) {
  const stored = products.flatMap(product => product.image && !studioImageUrl({ id: '', asset_path: product.image })
    ? [{ id: product.id, path: product.image }] : [])
  const { data: covers } = stored.length
    ? await db.from('product_images').select('id,product_id,asset_path')
      .in('product_id', stored.map(product => product.id))
      .in('asset_path', stored.map(product => product.path))
    : { data: [] }
  return products.map(product => {
    const match = covers?.find(cover => cover.product_id === product.id && cover.asset_path === product.image)
    const url = match ? studioImageUrl(match, product.id) : product.image && studioImageUrl({ id: '', asset_path: product.image })
    return { ...product, image: url || null }
  })
}
