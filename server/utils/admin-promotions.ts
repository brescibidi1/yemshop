import type { privilegedClient } from './admin-auth'
import { configuredAvailability, variantLabel } from '~~/shared/product-configuration'
import { studioImageUrl } from '~~/shared/product-media'
import { readStudioConfiguration, type StudioProduct } from '~~/shared/product-studio'
import { validPromotion, type PromotionProduct, type PromotionTarget } from '~~/shared/promotions'

export const promotionFields = 'id,name,slug,reference,category_id,regular_price_xof,promotional_price_xof,publication,availability,stock_quantity,updated_at,category:categories!inner(id,name,is_visible,preview_key),product_images!product_images_product_id_fkey(id,asset_path,alt_text,sort_order,is_primary),product_options(id,name,sort_order,values:product_option_values(id,label,sort_order)),product_variants!product_variants_product_id_fkey(id,reference,option_value_ids,regular_price_xof,promotional_price_xof,availability,stock_quantity,is_active)'
export type PromotionRow = Pick<StudioProduct, 'id' | 'name' | 'slug' | 'reference' | 'category_id' | 'regular_price_xof' | 'promotional_price_xof' | 'publication' | 'availability' | 'stock_quantity' | 'updated_at' | 'product_images' | 'product_options' | 'product_variants'> & { category: { id: string; name: string; is_visible: boolean } }

export async function readPromotions(db: ReturnType<typeof privilegedClient>): Promise<PromotionProduct[] | null> {
  const offers: PromotionProduct[] = []
  const batch = 100
  for (let offset = 0; ; offset += batch) {
    const { data, error } = await db.from('products')
      .select(promotionFields + ',discounted:product_variants!product_variants_product_id_fkey()')
      .not('discounted.promotional_price_xof', 'is', null)
      .or('promotional_price_xof.not.is.null,discounted.not.is.null')
      .order('id').range(offset, offset + batch - 1)
    if (error || !data) return null
    offers.push(...(data as unknown as PromotionRow[]).map(presentPromotion).filter(row => row.offers.length))
    if (data.length < batch) return offers
  }
}

export function publiclyEffectivePromotion(product: PromotionProduct) {
  return product.publicEligible && product.offers.some(offer => offer.usable)
}

export function presentPromotion(row: PromotionRow): PromotionProduct {
  const config = readStudioConfiguration({ ...row, product_specifications: [], product_highlights: [] })
  const active = config.variants.filter(variant => variant.is_active)
  const inheriting = active.filter(variant => variant.regular_price_xof === null)
  const availability = configuredAvailability(config)
  const target: PromotionTarget = {
    variant: null, label: null, regular: row.regular_price_xof,
    price: validPromotion(row.regular_price_xof, row.promotional_price_xof) ? row.promotional_price_xof : null,
    usable: config.variants.length
      ? inheriting.some(variant => configuredAvailability(config, variant) !== 'unavailable')
      : !config.options.length && availability !== 'unavailable',
    affected: inheriting.length,
  }
  const variantTargets: PromotionTarget[] = config.variants.flatMap(variant => {
    const regular = variant.regular_price_xof
    const label = variantLabel(config.options, variant)
    if (!regular || !label) return []
    return [{
      variant: variant.id, label, regular,
      price: validPromotion(regular, variant.promotional_price_xof) ? variant.promotional_price_xof : null,
      usable: configuredAvailability(config, variant) !== 'unavailable', affected: 1,
    }]
  })
  const offers = variantTargets.filter(variant => variant.price !== null)
  if (target.price !== null) offers.unshift(target)
  offers.sort((a, b) => Number(b.usable) - Number(a.usable))
  const cover = [...row.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)[0]
  return {
    id: row.id, slug: row.slug, name: row.name, reference: row.reference,
    category: { id: row.category.id, name: row.category.name, visible: row.category.is_visible },
    image: cover ? studioImageUrl(cover, row.id) || null : null,
    publication: row.publication, availability, version: row.updated_at,
    target, variantTargets, offers, varied: Boolean(config.variants.length || config.options.length),
    publicEligible: row.publication === 'published' && row.category.is_visible
      && (!config.options.length || (config.variants.length > 0 && config.options.every(option => option.values.length > 0))),
  }
}
