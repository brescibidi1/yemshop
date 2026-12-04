import { studioImageUrl } from '~~/shared/product-media'
import { lookLimits, type AdminLook, type LookProduct } from '~~/shared/looks'
import type { privilegedClient } from './admin-auth'
import { catalogProductFields, presentCatalogProduct, type CatalogRow } from './public-catalog'
import { studioError } from './product-studio'

type LookDatabase = ReturnType<typeof privilegedClient>
type LookRow = {
  id: string
  name: string
  description: string
  display_order: number
  is_visible: boolean
  revision: string
  look_products: { product_id: string; position: number }[]
}

const fields = 'id,name,description,display_order,is_visible,revision,look_products(product_id,position)'

export function orderedProducts(row: LookRow) {
  return [...row.look_products].sort((a, b) => a.position - b.position).map(item => item.product_id)
}

export async function readLookRows(db: LookDatabase, options: { publicOnly?: boolean; id?: string } = {}) {
  const rows: LookRow[] = []
  const page = 80
  for (let offset = 0; ; offset += page) {
    let query = db.from('looks').select(fields).order('display_order').order('id')
    if (options.publicOnly) query = query.eq('is_visible', true)
    if (options.id) query = query.eq('id', options.id)
    const { data, error } = await query.range(offset, offset + page - 1)
    if (error || !data) {
      if (options.publicOnly) {
        if (error && !['42P01', 'PGRST205'].includes(error.code)) console.error('Unable to read storefront looks', error.code)
        return []
      }
      studioError(503, 'look_load_failed')
    }
    rows.push(...data as LookRow[])
    if (data.length < page) return rows
  }
}

export function presentLookProduct(row: CatalogRow): LookProduct {
  const piece = presentCatalogProduct(row)
  const cover = [...row.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)[0]
  const available = piece.variants?.filter(variant => variant.available) ?? []
  return {
    id: row.id, name: row.name, reference: row.reference, category: row.category.name,
    image: cover ? studioImageUrl(cover, row.id) || null : null,
    publication: row.publication,
    eligibility: row.publication !== 'published' ? 'unpublished' : !row.category.is_visible ? 'categoryHidden'
      : piece.availability === 'unavailable' ? 'unavailable' : 'eligible',
    min: piece.price, max: available.length ? Math.max(...available.map(variant => variant.price)) : piece.price,
    promotion: Boolean(piece.hasOffer),
  }
}

export async function lookProductMap(db: LookDatabase, ids: string[]) {
  const distinct = [...new Set(ids)]
  const products = new Map<string, LookProduct>()
  for (let offset = 0; offset < distinct.length; offset += 75) {
    const { data, error } = await db.from('products').select(catalogProductFields).in('id', distinct.slice(offset, offset + 75))
    if (error || !data) studioError(503, 'look_load_failed')
    for (const row of data as unknown as CatalogRow[]) products.set(row.id, presentLookProduct(row))
  }
  return products
}

export function presentLook(row: LookRow, products: Map<string, LookProduct>): AdminLook {
  const productIds = orderedProducts(row)
  return {
    id: row.id, name: row.name, description: row.description, order: row.display_order,
    visible: row.is_visible, revision: row.revision, productIds,
    products: productIds.flatMap(id => {
      const product = products.get(id)
      return product ? [product] : []
    }),
  }
}

export function lookQueryPage(value: unknown) {
  const page = value === undefined ? 1 : typeof value === 'string' ? Number(value) : NaN
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) studioError(400, 'look_invalid')
  return (page - 1) * lookLimits.page
}
