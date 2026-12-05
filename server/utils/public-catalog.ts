import { createError, setResponseHeader, type H3Event } from 'h3'
import { privilegedClient } from './admin-auth'
import { promotionFields, type PromotionRow } from './admin-promotions'
import { configuredAvailability, configuredPrice, variantLabel } from '~~/shared/product-configuration'
import { readStudioConfiguration } from '~~/shared/product-studio'
import { publicProductReference } from '~~/shared/product-reference'
import { studioImageUrl } from '~~/shared/product-media'
import { validPromotion, validXof } from '~~/shared/promotions'
import type { Piece } from '~/data/lookbook'

export type CatalogRow = Omit<PromotionRow, 'category'> & {
  category: PromotionRow['category'] & { preview_key: string | null }
  description: string[] | null
  care_instructions: string[] | null
  created_at: string
  product_specifications: Parameters<typeof readStudioConfiguration>[0]['product_specifications']
  product_highlights: Parameters<typeof readStudioConfiguration>[0]['product_highlights']
}

export function catalogError(statusCode: number) {
  return createError({ statusCode, statusMessage: statusCode === 409 ? 'Selection changed' : 'Catalog unavailable' })
}

export const catalogProductFields = promotionFields
  + ',description,care_instructions,created_at,product_specifications(id,label,value,sort_order),product_highlights(id,body,sort_order)'

export function catalogQuery(event: H3Event) {
  return privilegedClient(event).from('products')
    .select(catalogProductFields)
    .eq('publication', 'published').eq('category.is_visible', true)
}

export function publicRows(data: unknown) {
  return ((data ?? []) as CatalogRow[]).filter(row => row.publication === 'published' && row.category?.is_visible && validXof(row.regular_price_xof))
}

export function publicPrices(row: CatalogRow) {
  const config = readStudioConfiguration(row)
  const base = sellingPrice(row.regular_price_xof, row.promotional_price_xof)
  const anyOptions = Boolean(config.options.length || config.variants.length)
  const variants = config.variants.filter(variant => variant.is_active && config.options.length > 0
    && config.options.every(option => option.values.some(value => variant.option_value_ids.includes(value.id)))).map(variant => {
    const { regular, promo } = configuredPrice(row.regular_price_xof, row.promotional_price_xof, variant)
    const values = config.options.map(option => ({
      name: option.name,
      value: option.values.find(value => variant.option_value_ids.includes(value.id))?.label,
    }))
    return {
      id: variant.id,
      label: variantLabel(config.options, variant),
      size: values.find(item => /pointure|taille/i.test(item.name))?.value,
      color: values.find(item => /couleur|coloris/i.test(item.name))?.value,
      ...sellingPrice(regular, promo),
      available: configuredAvailability(config, variant) !== 'unavailable',
      stock: variant.stock_quantity,
    }
  }).filter(variant => variant.label)
  return { config, base, variants, anyOptions }
}

function sellingPrice(regular: number, promotion: number | null) {
  return validPromotion(regular, promotion) ? { price: promotion, previousPrice: regular } : { price: regular }
}

const families = ['sneakers', 'heels', 'shirts', 'caps', 'bags', 'wallets'] as const

export function presentCatalogProduct(row: CatalogRow): Piece {
  const { config, base, variants, anyOptions } = publicPrices(row)
  const sellable = variants.filter(variant => variant.available)
  const priced = sellable.length ? sellable : variants
  const first = [...priced].sort((a, b) => a.price - b.price)[0]
  const position = first ?? base
  const fromPrice = priced.some(variant => variant.price !== position.price)
  const photos = [...row.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
  const images = photos.map(photo => studioImageUrl(photo) || '/api/catalog/products/media/' + row.id + '/' + photo.id)
  const category = families.find(family => family === row.category.preview_key) ?? 'other'
  const availability = anyOptions
    ? (sellable.length ? configuredAvailability(config) : 'unavailable')
    : configuredAvailability(config)
  return {
    id: row.id, slug: row.slug, reference: publicProductReference(row.reference), category, categoryId: row.category.id,
    name: row.name,
    description: row.description?.map(paragraph => paragraph?.trim()).filter(Boolean).join('\n\n') || undefined,
    imageAlt: photos[0]?.alt_text?.trim() || row.name,
    addedAt: row.created_at, price: position.price, previousPrice: fromPrice || priced.some(variant => variant.previousPrice !== position.previousPrice) ? undefined : position.previousPrice,
    fromPrice, hasOffer: anyOptions ? sellable.some(variant => variant.previousPrice !== undefined) : base.previousPrice !== undefined,
    availability: availability === 'confirmation' ? undefined : availability,
    sizes: [...new Set(sellable.flatMap(variant => variant.size ? [variant.size] : []))],
    colors: [...new Set(sellable.flatMap(variant => variant.color ? [variant.color] : []))],
    variants: anyOptions ? variants.map(({ stock: _stock, ...variant }) => variant) : undefined,
    images, details: {
      specifications: config.specifications, highlights: config.highlights.map(item => item.body),
      care: row.care_instructions ?? undefined,
    },
  }
}

export function privateCatalogResponse(event: H3Event) {
  setResponseHeader(event, 'Cache-Control', 'no-store')
}
