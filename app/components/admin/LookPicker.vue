<script setup lang="ts">
import type { gsap } from 'gsap'
import { lookLimits, type LookPicker, type LookProduct } from '~~/shared/looks'

const props = defineProps<{ products: readonly LookProduct[] }>()
const emit = defineEmits<{ confirm: [products: LookProduct[]] }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('picker')
const term = ref('')
const q = ref('')
const category = ref('')
const page = ref(1)
const categories = ref<LookPicker['categories']>([])
const selection = shallowRef<LookProduct[]>([])
const existing = computed(() => new Set(props.products.map(item => item.id)))
const checked = computed(() => new Set(selection.value.map(item => item.id)))
const atLimit = computed(() => props.products.length + selection.value.length >= lookLimits.products)
const status = ref<'pending' | 'ready' | 'error'>('pending')
const result = shallowRef<LookPicker>()
const options = computed(() => [{ value: '', label: t('looks.allCategories') }, ...categories.value.map(item => ({ value: item.id, label: item.name }))])
let request: AbortController | undefined
let searchTimer: ReturnType<typeof setTimeout> | undefined
let motion: MediaQueryList | undefined
let context: gsap.Context | undefined

async function load() {
  request?.abort()
  const current = new AbortController()
  request = current
  status.value = 'pending'
  try {
    const data = await $fetch<LookPicker>('/api/admin/looks/products', {
      query: { q: q.value, category: category.value, page: page.value, facets: categories.value.length ? undefined : '1' },
      signal: current.signal,
    })
    if (current.signal.aborted) return
    result.value = data
    if (data.categories.length) categories.value = data.categories
    status.value = 'ready'
  } catch {
    if (!current.signal.aborted) status.value = 'error'
  }
}

function toggle(product: LookProduct, event: Event) {
  if (existing.value.has(product.id)) return
  if (checked.value.has(product.id)) selection.value = selection.value.filter(item => item.id !== product.id)
  else if (!atLimit.value) selection.value = [...selection.value, product]
  if (context && !motion?.matches && event.currentTarget instanceof HTMLElement) {
    const indicator = event.currentTarget.querySelector('.look-pick-indicator')
    context.add(() => $gsap.fromTo(indicator, { scale: .78 }, { scale: 1, duration: .18, overwrite: true, clearProps: 'transform' }))
  }
}
function selectCategory(id?: string) {
  page.value = 1
  category.value = id ?? ''
  void load()
}
function browse(next: number) {
  page.value = next
  void load()
}
watch(term, value => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { q.value = value.trim(); browse(1) }, 220)
})
onMounted(() => {
  if (root.value && $gsap) {
    motion = matchMedia('(prefers-reduced-motion: reduce)')
    context = $gsap.context(() => {}, root.value)
  }
  void load()
})
onUnmounted(() => { request?.abort(); clearTimeout(searchTimer); context?.revert() })
</script>

<template>
  <div ref="picker" class="look-picker">
    <div class="look-picker-filters">
      <label class="look-search"><Icon name="solar:magnifier-linear" mode="svg" aria-hidden="true" /><input v-model="term" type="search" maxlength="100" :aria-label="t('looks.productSearch')" :placeholder="t('looks.productSearch')"></label>
      <StreetSelect :model-value="category" :options="options" :label="t('looks.category')" appearance="native" hide-label @update:model-value="selectCategory" />
    </div>
    <div v-if="status === 'pending'" class="look-feedback" role="status"><Icon name="solar:gallery-linear" aria-hidden="true" />{{ t('looks.loadingProducts') }}</div>
    <div v-else-if="status === 'error'" class="look-feedback" role="alert">{{ t('looks.loadFailed') }}<button class="look-button" type="button" @click="load">{{ t('studio.retry') }}</button></div>
    <div v-else-if="!result?.rows.length" class="look-feedback">{{ t('looks.noProducts') }}</div>
    <ul v-else class="look-picker-list">
      <li v-for="product in result.rows" :key="product.id">
        <button class="look-picker-row" type="button" :aria-pressed="existing.has(product.id) || checked.has(product.id)"
          :disabled="existing.has(product.id) || (!checked.has(product.id) && atLimit)" @click="toggle(product, $event)">
          <span class="look-thumb"><AdminInventoryCover :src="product.image" /></span>
          <span class="look-picker-info"><strong>{{ product.name }}</strong><small>{{ product.category }}</small>
            <small v-if="existing.has(product.id)">{{ t('looks.alreadyIncluded') }}</small>
            <small v-else-if="product.eligibility !== 'eligible'" class="look-warning">{{ t('looks.eligibility.' + product.eligibility) }}</small>
          </span>
          <span class="look-picker-price">
            <AdminLookPrice :min="product.min" :max="product.max" />
            <small v-if="product.promotion" class="look-sale">{{ t('looks.promotion') }}</small>
          </span>
          <span class="look-pick-indicator" aria-hidden="true"><Icon :name="existing.has(product.id) || checked.has(product.id) ? 'solar:check-circle-bold-duotone' : 'solar:add-circle-linear'" mode="svg" /></span>
        </button>
      </li>
    </ul>
    <div v-if="page > 1 || result?.more" class="look-pagination">
      <button class="look-button" type="button" :disabled="page === 1 || status === 'pending'" @click="browse(page - 1)">{{ t('inventory.prev') }}</button>
      <button class="look-button" type="button" :disabled="!result?.more || status === 'pending'" @click="browse(page + 1)">{{ t('inventory.next') }}</button>
    </div>
    <div class="look-picker-footer">
      <p v-if="atLimit">{{ t('looks.limit', { count: lookLimits.products }) }}</p>
      <button class="look-button look-primary" type="button" :disabled="!selection.length" @click="emit('confirm', selection)">
        {{ t('looks.confirmSelection', selection.length) }}
      </button>
    </div>
  </div>
</template>
