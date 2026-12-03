import { inventoryId } from '~~/shared/admin-inventory'
import { availabilityValues, combinationKey, configurationLimits, type Availability, type ProductConfiguration } from '~~/shared/product-configuration'
import { studioError } from './product-studio'

const fail = (): never => studioError(400, 'invalidConfiguration')
type Row = Record<string, unknown>
function row(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fail()
  return value as Row
}
function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max) return fail()
  return value
}
function unique(values: string[]) {
  if (new Set(values).size !== values.length) fail()
}
function label(value: unknown, max: number) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) return fail()
  return value.trim()
}
export function configId(value: unknown) {
  if (typeof value !== 'string' || !inventoryId.test(value)) return fail()
  return value.toLowerCase()
}
export function configVersion(value: unknown) {
  if (typeof value !== 'string' || value.length > 40 || !Number.isFinite(Date.parse(value))) return fail()
  return value
}
function number(value: unknown) {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 2147483647) return fail()
  return value
}
function availability(value: unknown): Availability {
  if (typeof value !== 'string' || !availabilityValues.includes(value as Availability)) return fail()
  return value as Availability
}
const folded = (text: string) => text.normalize('NFC').toLocaleLowerCase('fr')

export function configurationPayload(value: unknown): ProductConfiguration {
  const input = row(value)
  const owners = new Map<string, string>()
  const options = list(input.options, configurationLimits.options).map(value => {
    const item = row(value)
    const id = configId(item.id)
    const values = list(item.values, configurationLimits.values).map(value => {
      const optionValue = row(value)
      const valueId = configId(optionValue.id)
      if (owners.has(valueId)) fail()
      owners.set(valueId, id)
      return { id: valueId, label: label(optionValue.label, 70) }
    })
    unique(values.map(item => folded(item.label)))
    return { id, name: label(item.name, 70), values }
  })
  unique(options.map(option => option.id))
  unique(options.map(option => folded(option.name)))
  const variants = list(input.variants, configurationLimits.variants).map(value => {
    const item = row(value)
    const ids = list(item.option_value_ids, configurationLimits.options).map(configId).sort()
    if (!options.length || ids.length !== options.length
      || ids.some(id => !owners.has(id)) || new Set(ids.map(id => owners.get(id))).size !== options.length) fail()
    const price = number(item.regular_price_xof)
    const promo = number(item.promotional_price_xof)
    if (promo !== null && (price === null || promo >= price)) fail()
    if (typeof item.is_active !== 'boolean') return fail()
    return {
      id: configId(item.id), reference: item.reference === null ? null : label(item.reference, 100),
      option_value_ids: ids, regular_price_xof: price, promotional_price_xof: promo,
      availability: item.availability === null ? null : availability(item.availability),
      stock_quantity: number(item.stock_quantity), is_active: item.is_active,
    }
  }).sort((a,b) => a.id.localeCompare(b.id))
  unique(variants.map(variant => variant.id))
  unique(variants.map(variant => combinationKey(variant.option_value_ids)))
  unique(variants.flatMap(variant => variant.reference ? [variant.reference] : []))
  const specifications = list(input.specifications, configurationLimits.details).map(value => {
    const item = row(value)
    return { id: configId(item.id), label: label(item.label, 100), value: label(item.value, 500) }
  })
  const highlights = list(input.highlights, configurationLimits.details).map(value => {
    const item = row(value)
    return { id: configId(item.id), body: label(item.body, 250) }
  })
  unique(specifications.map(item => item.id))
  unique(specifications.map(item => folded(item.label)))
  unique(highlights.map(item => item.id))
  unique(highlights.map(item => folded(item.body)))
  return {
    availability: availability(input.availability), stock_quantity: number(input.stock_quantity),
    options, variants, specifications, highlights,
  }
}

export function confirmedIds(value: unknown) {
  return list(value, configurationLimits.variants).map(configId)
}
