import { defineEventHandler, getHeader, readBody } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { configuredAvailability } from '~~/shared/product-configuration'
import { readStudioConfiguration, type StudioProduct } from '~~/shared/product-studio'
import { promotionPageSize, timestampPattern, validPromotion, validXof, type PromotionMutation, type PromotionOutcome } from '~~/shared/promotions'
import { studioClient, studioError, studioFields } from '../../utils/product-studio'

function mutation(value: unknown): value is PromotionMutation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const row = value as Record<string, unknown>
  return Object.keys(row).every(key => ['id', 'version', 'variant', 'price', 'replace'].includes(key))
    && typeof row.id === 'string' && inventoryId.test(row.id)
    && typeof row.version === 'string' && timestampPattern.test(row.version) && Number.isFinite(Date.parse(row.version))
    && (row.variant === null || (typeof row.variant === 'string' && inventoryId.test(row.variant)))
    && (row.price === null || validXof(row.price)) && typeof row.replace === 'boolean'
}

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  if (Number(getHeader(event, 'content-length')) > 12000) studioError(413, 'invalidFields')
  const body = await readBody<{ items?: unknown }>(event)
  if (!Array.isArray(body?.items) || !body.items.length || body.items.length > promotionPageSize
    || !body.items.every(mutation) || new Set(body.items.map(row => row.id.toLowerCase())).size !== body.items.length
    || (body.items.length > 1 && body.items.some(row => row.variant !== null))) studioError(400, 'invalidFields')

  const outcomes: PromotionOutcome[] = []
  for (const item of body.items) {
    const report = (outcome: PromotionOutcome['outcome']) => ({ id: item.id, variant: item.variant, outcome })
    try {
      const { data, error } = await db.from('products').select(studioFields).eq('id', item.id).maybeSingle()
      if (error) { outcomes.push(report('failed')); continue }
      if (!data) { outcomes.push(report('unavailable')); continue }
      const product = data as unknown as StudioProduct
      const configuration = readStudioConfiguration(product)
      const variant = item.variant ? configuration.variants.find(row => row.id === item.variant) : null
      if (product.publication === 'archived' || (item.variant && (!variant || variant.regular_price_xof === null))) {
        outcomes.push(report('unavailable')); continue
      }
      const regular = variant?.regular_price_xof ?? product.regular_price_xof
      const current = variant ? variant.promotional_price_xof : product.promotional_price_xof
      if (current === item.price) { outcomes.push(report('saved')); continue }
      if (product.updated_at !== item.version) { outcomes.push(report('conflict')); continue }
      if (item.price !== null && !validPromotion(regular, item.price)) { outcomes.push(report('invalid')); continue }
      const usable = variant ? configuredAvailability(configuration, variant) !== 'unavailable'
        : configuration.variants.length
          ? configuration.variants.some(row => row.regular_price_xof === null && configuredAvailability(configuration, row) !== 'unavailable')
          : !configuration.options.length && configuredAvailability(configuration) !== 'unavailable'
      if (item.price !== null && !usable && current === null) { outcomes.push(report('unavailable')); continue }
      if (current !== null && !item.replace) { outcomes.push(report('replacement')); continue }

      if (variant) {
        variant.promotional_price_xof = item.price
        const result = await db.rpc('admin_save_product_configuration', {
          target: item.id, expected: item.version, configuration, confirmed_removals: [],
        })
        outcomes.push(report(result.error?.message === 'configuration_conflict' ? 'conflict' : result.error || !result.data ? 'failed' : 'saved'))
      } else {
        const result = await db.from('products').update({ promotional_price_xof: item.price })
          .eq('id', item.id).eq('updated_at', item.version).neq('publication', 'archived').select('id').maybeSingle()
        outcomes.push(report(result.error ? 'failed' : result.data ? 'saved' : 'conflict'))
      }
    } catch {
      outcomes.push(report('failed'))
    }
  }
  return { outcomes }
})
