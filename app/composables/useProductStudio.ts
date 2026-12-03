import { studioAmount, studioMoney, studioSlug, studioSlugPattern, type StudioCategory, type StudioData, type StudioProduct } from '~~/shared/product-studio'

export function useProductStudio(id?: string) {
  const { t } = useI18n()
  const product = shallowRef<StudioProduct | null>(null)
  const categories = ref<StudioCategory[]>([])
  const editor = reactive({ name: '', categoryId: '', reference: '', description: '', slug: '', price: '', promoPrice: '', promo: false })
  const saved = ref('')
  const saving = ref(false)
  const attempted = ref(false)
  const manualSlug = ref(Boolean(id))
  const notice = ref<{ key: string; error: boolean }>()
  const snapshot = () => JSON.stringify(editor)
  const dirty = computed(() => Boolean(saved.value) && snapshot() !== saved.value)
  const price = computed(() => studioAmount(editor.price))
  const promo = computed(() => editor.promo ? studioAmount(editor.promoPrice) : null)
  const validPromo = computed(() => promo.value !== null && price.value !== null && promo.value < price.value ? promo.value : null)
  const identityReady = computed(() => Boolean(editor.name.trim() && editor.reference.trim() && editor.categoryId && studioSlugPattern.test(editor.slug)))
  const pricingReady = computed(() => price.value !== null && (!editor.promo || validPromo.value !== null))
  let creationId: string | undefined

  const { data, status, error, refresh } = useAsyncData('product-studio:' + (id ?? 'new'), (_, { signal }) =>
    $fetch<StudioData>('/api/admin/product-studio', { query: id ? { id } : undefined, signal }),
  { server: false, getCachedData: () => undefined })

  watch(data, (result) => {
    if (!result || dirty.value || saving.value) return
    categories.value = result.categories
    if (result.product) setProduct(result.product)
    else saved.value = snapshot()
  }, { immediate: true })

  function setProduct(item: StudioProduct) {
    product.value = item
    Object.assign(editor, {
      name: item.name, categoryId: item.category_id, reference: item.reference, slug: item.slug,
      description: item.description?.join('\n\n') ?? '',
      price: studioMoney.format(item.regular_price_xof),
      promo: item.promotional_price_xof !== null,
      promoPrice: item.promotional_price_xof === null ? '' : studioMoney.format(item.promotional_price_xof),
    })
    saved.value = snapshot()
  }

  function setName(value?: string) {
    editor.name = value ?? ''
    if (!manualSlug.value) editor.slug = studioSlug(editor.name)
  }

  async function save() {
    if (saving.value || product.value?.publication === 'archived') return
    attempted.value = true
    if (!identityReady.value || !pricingReady.value) {
      notice.value = { key: 'invalidFields', error: true }
      return
    }
    saving.value = true
    const initial = snapshot()
    const previous = product.value
    if (!previous) creationId ??= crypto.randomUUID()
    const originalDescription = previous?.description?.join('\n\n') ?? ''
    try {
      const item = await $fetch<StudioProduct>('/api/admin/product-studio', {
        method: 'POST',
        body: {
          id: previous?.id ?? creationId, version: previous?.updated_at ?? null,
          name: editor.name, categoryId: editor.categoryId, reference: editor.reference, slug: editor.slug,
          price: price.value, promotion: validPromo.value,
          description: editor.description === originalDescription ? undefined : editor.description,
        },
      })
      if (snapshot() === initial) setProduct(item)
      else {
        product.value = item
        saved.value = initial
      }
      clearNuxtData('admin-inventory')
      notice.value = { key: 'saved', error: false }
      return previous ? undefined : item.id
    } catch (cause) {
      notice.value = { key: studioIssue(cause, 'saveFailed'), error: true }
    } finally {
      saving.value = false
    }
  }

  return { t, product, categories, editor, dirty, saving, attempted, manualSlug, notice, price, validPromo, identityReady, pricingReady, status, error, refresh, setName, save }
}

export function studioIssue(cause: unknown, fallback: string) {
  const key = (cause as { data?: { statusMessage?: string } } | null)?.data?.statusMessage
  return key && ['invalidFields', 'invalidCategory', 'missingProduct', 'hiddenCategory', 'duplicateProduct', 'duplicateCategory', 'staleProduct', 'archived'].includes(key) ? key : fallback
}
