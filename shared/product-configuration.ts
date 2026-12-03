export const configurationLimits = { options: 4, values: 30, variants: 100, details: 24 } as const
export const availabilityValues = ['confirmation', 'available', 'unavailable'] as const
export type Availability = typeof availabilityValues[number]
export interface OptionValue { id: string; label: string }
export interface ProductOption { id: string; name: string; values: OptionValue[] }
export interface ProductVariant {
  id: string
  reference: string | null
  option_value_ids: string[]
  regular_price_xof: number | null
  promotional_price_xof: number | null
  availability: Availability | null
  stock_quantity: number | null
  is_active: boolean
}
export interface ProductConfiguration {
  availability: Availability
  stock_quantity: number | null
  options: ProductOption[]
  variants: ProductVariant[]
  specifications: { id: string; label: string; value: string }[]
  highlights: { id: string; body: string }[]
}
export interface ConfigurationResult { configuration: ProductConfiguration; version: string }

export const optionPresets = [
  { key: 'shoe', name: 'Pointure EU', values: Array.from({ length: 14 }, (_, index) => String(35 + index)) },
  { key: 'size', name: 'Taille', values: ['XXS','XS','S','M','L','XL','XXL','XXXL'] },
  { key: 'color', name: 'Couleur', values: ['Noir','Blanc','Beige','Marron','Gris','Bleu','Vert','Rouge'] },
  { key: 'one', name: 'Taille unique', values: ['TU'] },
  { key: 'capacity', name: 'Contenance', values: ['30 ml','50 ml','100 ml','250 ml'] },
  { key: 'other', name: '', values: [] },
] as const

export function emptyConfiguration(): ProductConfiguration {
  return { availability: 'confirmation', stock_quantity: null, options: [], variants: [], specifications: [], highlights: [] }
}

export function combinationKey(ids: readonly string[]) {
  return [...ids].sort().join('/')
}

export function combinations(options: ProductOption[]): string[][] | null {
  if (!options.length || options.some(option => !option.values.length)) return []
  if (options.reduce((count, option) => count * option.values.length, 1) > configurationLimits.variants) return null
  return options.reduce<string[][]>((rows, option) =>
    rows.flatMap(row => option.values.map(value => [...row, value.id])), [[]])
}

export function variantLabel(options: ProductOption[], variant: ProductVariant) {
  return options.map(option => option.values.find(value => variant.option_value_ids.includes(value.id))?.label)
    .filter(Boolean).join(' / ')
}

export function configuredPrice(base: number, promo: number | null, variant?: ProductVariant) {
  const override = variant?.regular_price_xof
  return override == null ? { regular: base, promo } : { regular: override, promo: variant?.promotional_price_xof ?? null }
}

export function configuredAvailability(config: ProductConfiguration, variant?: ProductVariant): Availability {
  if (config.availability === 'unavailable' || variant?.is_active === false) return 'unavailable'
  if (variant ? variant.stock_quantity === 0 : !config.variants.length && config.stock_quantity === 0) return 'unavailable'
  if (variant) return variant.availability ?? config.availability
  if (!config.variants.length) return config.availability
  const states = config.variants.map(item => configuredAvailability(config, item))
  return states.includes('available') ? 'available' : states.includes('confirmation') ? 'confirmation' : 'unavailable'
}
