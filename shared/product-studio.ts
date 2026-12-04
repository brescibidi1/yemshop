import type { ProductConfiguration, ProductOption, ProductVariant } from './product-configuration'
import type { StudioImage } from './product-media'

export const studioSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const studioMoney = new Intl.NumberFormat('fr-BJ')
export const studioSections = ['identity', 'photo', 'pricing', 'variants', 'availability', 'details'] as const
export type StudioSection = typeof studioSections[number]

export function studioSlug(name: string) {
  return name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function studioAmount(value: string) {
  const digits = value.replace(/\s/g, '')
  if (!/^\d+$/.test(digits)) return null
  const amount = Number(digits)
  return amount <= 2147483647 ? amount : null
}

export interface StudioCategory {
  id: string
  name: string
  is_visible: boolean
}

export interface StudioProduct {
  id: string
  name: string
  slug: string
  reference: string
  category_id: string
  description: string[] | null
  regular_price_xof: number
  promotional_price_xof: number | null
  publication: 'draft' | 'published' | 'archived'
  availability: 'confirmation' | 'available' | 'unavailable'
  stock_quantity: number | null
  care_instructions: string[] | null
  updated_at: string
  product_images: StudioImage[]
  product_options: { id: string; name: string; sort_order: number; values: (ProductOption['values'][number] & { sort_order: number })[] }[]
  product_variants: ProductVariant[]
  product_specifications: { id: string; label: string; value: string; sort_order: number }[]
  product_highlights: { id: string; body: string; sort_order: number }[]
}

export interface StudioData {
  categories: StudioCategory[]
  product: StudioProduct | null
}

type ConfigurationFields = Pick<StudioProduct, 'availability' | 'stock_quantity' | 'product_options' | 'product_variants' | 'product_specifications' | 'product_highlights'>

export function readStudioConfiguration(product: ConfigurationFields): ProductConfiguration {
  const ordered = <T extends { sort_order: number }>(rows: T[]) => [...rows].sort((a,b) => a.sort_order - b.sort_order)
  return {
    availability: product.availability, stock_quantity: product.stock_quantity,
    options: ordered(product.product_options).map(({ id, name, values }) => ({
      id, name, values: ordered(values).map(({ id, label }) => ({ id, label })),
    })),
    variants: [...product.product_variants].sort((a,b) => a.id.localeCompare(b.id)),
    specifications: ordered(product.product_specifications).map(({ id, label, value }) => ({ id, label, value })),
    highlights: ordered(product.product_highlights).map(({ id, body }) => ({ id, body })),
  }
}
