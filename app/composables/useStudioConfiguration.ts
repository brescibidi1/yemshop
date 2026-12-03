import { combinationKey, combinations, emptyConfiguration, type ConfigurationResult, type ProductConfiguration, type ProductVariant } from '~~/shared/product-configuration'
import type { StudioProduct } from '~~/shared/product-studio'

export function readStudioConfiguration(product: StudioProduct): ProductConfiguration {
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

export function useStudioConfiguration(product: Ref<StudioProduct | null>) {
  const model = ref<ProductConfiguration>(emptyConfiguration())
  const persisted = ref<ProductConfiguration>(emptyConfiguration())
  const message = ref('')
  const matrix = computed(() => combinations(model.value.options))
  const variants = computed(() => {
    const sets = model.value.options.map(option => new Set(option.values.map(value => value.id)))
    return model.value.variants.filter(variant => sets.length > 0 && variant.option_value_ids.length === sets.length
      && sets.every(ids => variant.option_value_ids.some(id => ids.has(id))))
  })
  const removed = computed(() => persisted.value.variants.filter(old => !variants.value.some(item => item.id === old.id)))
  const newIds = computed(() => new Set(persisted.value.variants.map(item => item.id)))
  const body = computed(() => ({ ...model.value, variants: [...variants.value].sort((a,b) => a.id.localeCompare(b.id)) }))
  const snapshot = (value: ProductConfiguration) => JSON.stringify(value)
  const dirty = computed(() => snapshot(body.value) !== snapshot(persisted.value))
  const availabilityDirty = computed(() => model.value.availability !== persisted.value.availability
    || model.value.stock_quantity !== persisted.value.stock_quantity)
  const detailsDirty = computed(() => JSON.stringify([model.value.specifications,model.value.highlights])
    !== JSON.stringify([persisted.value.specifications,persisted.value.highlights]))
  const variantsDirty = computed(() => JSON.stringify([model.value.options,body.value.variants])
    !== JSON.stringify([persisted.value.options,persisted.value.variants]))
  const ready = computed(() => !model.value.options.length || (model.value.options.every(option => option.values.length > 0) && variants.value.length > 0))
  let loaded = false

  function hydrate(data: ProductConfiguration) {
    persisted.value = JSON.parse(JSON.stringify(data)) as ProductConfiguration
    model.value = JSON.parse(JSON.stringify(data)) as ProductConfiguration
    loaded = true
  }

  watch(product, (item) => {
    if (item && (!loaded || !dirty.value)) {
      if (!loaded && dirty.value) {
        persisted.value = readStudioConfiguration(item)
        loaded = true
      } else {
        hydrate(readStudioConfiguration(item))
      }
    }
  }, { immediate: true })

  function generate() {
    if (!matrix.value) { message.value = 'variantLimit'; return }
    if (!matrix.value.length) { message.value = 'chooseValues'; return }
    const retained = new Map(model.value.variants.map(variant => [combinationKey(variant.option_value_ids), variant]))
    const additions: ProductVariant[] = []
    for (const ids of matrix.value) {
      const key = combinationKey(ids)
      if (!retained.has(key)) additions.push({
        id: crypto.randomUUID(), option_value_ids: [...ids].sort(), reference: null,
        regular_price_xof: null, promotional_price_xof: null, availability: null, stock_quantity: null, is_active: true,
      })
    }
    model.value.variants.push(...additions)
    message.value = ''
  }

  async function persist(item: StudioProduct) {
    message.value = ''
    if ([model.value.stock_quantity, ...variants.value.flatMap(variant =>
      [variant.stock_quantity, variant.regular_price_xof, variant.promotional_price_xof])].some(value => value !== null && !Number.isInteger(value))) {
      message.value = 'invalidConfiguration'
      return false
    }
    try {
      const result = await $fetch<ConfigurationResult>('/api/admin/product-configuration', {
        method: 'POST', body: { product: item.id, version: item.updated_at,
          configuration: body.value, confirmedRemovals: removed.value.map(variant => variant.id) },
      })
      hydrate(result.configuration)
      loaded = false
      product.value = {
        ...item, updated_at: result.version,
        availability: result.configuration.availability, stock_quantity: result.configuration.stock_quantity,
        product_options: result.configuration.options.map((option, sort_order) => ({
          ...option, sort_order, values: option.values.map((value, index) => ({ ...value, sort_order: index })),
        })),
        product_variants: result.configuration.variants,
        product_specifications: result.configuration.specifications.map((entry, sort_order) => ({ ...entry, sort_order })),
        product_highlights: result.configuration.highlights.map((entry, sort_order) => ({ ...entry, sort_order })),
      }
      return true
    } catch (cause) {
      const key = (cause as { data?: { statusMessage?: string } })?.data?.statusMessage
      message.value = key && ['staleProduct','invalidConfiguration','configurationDuplicate'].includes(key) ? key : 'configurationFailed'
      return false
    }
  }
  return { model, dirty, availabilityDirty, detailsDirty, variantsDirty, variants, ready, matrix, removed, newIds, message, generate, persist }
}
export type StudioConfigurationEditor = ReturnType<typeof useStudioConfiguration>
