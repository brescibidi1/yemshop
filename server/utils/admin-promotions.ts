import { configuredAvailability, variantLabel } from '~~/shared/product-configuration'
import { studioImageUrl } from '~~/shared/product-media'
import { readStudioConfiguration, type StudioProduct } from '~~/shared/product-studio'
import { validPromotion, type PromotionProduct, type PromotionTarget } from '~~/shared/promotions'

export const promotionFields = 'id,name,slug,reference,category_id,regular_price_xof,promotional_price_xof,publication,availability,stock_quantity,updated_at,category:categories!inner(id,name,is_visible),product_images!product_images_product_id_fkey(id,asset_path,alt_text,sort_order,is_primary),product_options(id,name,sort_order,values:product_option_values(id,label,sort_order)),product_variants!product_variants_product_id_fkey(id,reference,option_value_ids,regular_price_xof,promotional_price_xof,availability,stock_quantity,is_active)'
export type PromotionRow = Pick<StudioProduct, 'id' | 'name' | 'slug' | 'reference' | 'category_id' | 'regular_price_xof' | 'promotional_price_xof' | 'publication' | 'availability' | 'stock_quantity' | 'updated_at' | 'product_images' | 'product_options' | 'product_variants'> & { category: { id: string; name: string; is_visible: boolean } }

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
  const offers: PromotionTarget[] = config.variants.flatMap(variant => {
    if (variant.regular_price_xof === null || !validPromotion(variant.regular_price_xof, variant.promotional_price_xof)) return []
    return [{
      variant: variant.id, label: variantLabel(config.options, variant), regular: variant.regular_price_xof,
      price: variant.promotional_price_xof, usable: configuredAvailability(config, variant) !== 'unavailable', affected: 1,
    }]
  })
  if (target.price !== null) offers.unshift(target)
  offers.sort((a, b) => Number(b.usable) - Number(a.usable))
  const cover = [...row.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)[0]
  return {
    id: row.id, slug: row.slug, name: row.name, reference: row.reference,
    category: { id: row.category.id, name: row.category.name, visible: row.category.is_visible },
    image: cover ? studioImageUrl(cover, row.id) || null : null,
    publication: row.publication, availability, version: row.updated_at,
    target, offers, varied: Boolean(config.variants.length || config.options.length),
    publicEligible: row.publication === 'published' && row.category.is_visible
      && (!config.options.length || (config.variants.length > 0 && config.options.every(option => option.values.length > 0))),
  }
}
