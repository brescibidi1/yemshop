<script setup lang="ts">
import type { gsap } from 'gsap'
import { promotionBasisPoints, promotionPageSize, promotionPercent, promotionPrice, validPromotion, type PromotionMutation, type PromotionOutcome, type PromotionProduct, type PromotionResults } from '~~/shared/promotions'
import { studioAmount, studioMoney } from '~~/shared/product-studio'

const props = defineProps<{ mode: 'create' | 'edit' | 'remove' | 'bulk'; initial?: PromotionProduct }>()
const emit = defineEmits<{ saved: [mode: typeof props.mode]; changed: [] }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const selected = shallowRef<PromotionProduct[]>(props.initial ? [props.initial] : [])
const variant = ref(props.initial?.offers[0]?.variant ?? '')
const method = ref<'fixed' | 'percent'>(props.mode === 'bulk' ? 'percent' : 'fixed')
const terms = ref('')
const page = ref(1)
const query = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined
let context: gsap.Context | undefined
const working = ref(false)
const replace = ref(false)
const error = ref('')
const results = ref<PromotionOutcome[]>([])
const partial = computed(() => results.value.some(row => row.outcome === 'saved'))
const checks = computed(() => new Map(results.value.map(row => [row.id, row.outcome])))
const product = computed(() => selected.value[0])
const scopes = computed(() => product.value ? props.mode === 'create' ? eligibleScopes(product.value) : product.value.offers : [])
const exchange = computed(() => props.mode === 'bulk' ? product.value?.target : scopes.value.find(item => (item.variant ?? '') === variant.value))
const modeIsPicker = computed(() => props.mode !== 'bulk' ? !selected.value.length : true)
const canEdit = computed(() => Boolean(product.value && product.value.publication !== 'archived' && exchange.value))
const amount = ref(exchange.value?.price == null ? '' : studioMoney.format(exchange.value.price))
const alternative = ref('')
const methods = ['fixed', 'percent'] as const
const requestNumber = ref(0)
const pickerStatus = ref<'idle' | 'pending' | 'success' | 'error'>('idle')
const picker = shallowRef<PromotionResults>()
const pickerForm = computed(() => ({ mode: 'picker', q: query.value, page: page.value }))
const knownOffer = computed(() => exchange.value?.price !== null && exchange.value?.price !== undefined)

function eligibleScopes(item: PromotionProduct) {
  return [item.target, ...item.variantTargets].filter(scope => scope.regular > 0 && (scope.usable || scope.price !== null))
}

function blocked(item: PromotionProduct) {
  if (item.publication === 'archived') return 'promotions.ineligibleArchived'
  if (props.mode !== 'bulk' && eligibleScopes(item).length) return ''
  if (item.target.regular === 0) return 'promotions.ineligiblePrice'
  if (!item.target.usable && item.target.price === null) return item.varied && item.target.affected === 0 && item.availability !== 'unavailable'
    ? 'promotions.ineligibleVariants' : 'promotions.ineligibleStock'
  return ''
}

function choose(item: PromotionProduct) {
  if (working.value || blocked(item) || checks.value.get(item.id) === 'saved') return
  if (props.mode === 'bulk') {
    const existing = selected.value.some(row => row.id === item.id)
    if (!existing && selected.value.length >= promotionPageSize) return
    selected.value = existing ? selected.value.filter(row => row.id !== item.id) : [...selected.value, item]
  } else {
    selected.value = [item]
    selectTarget(eligibleScopes(item)[0]?.variant)
  }
  replace.value = false
  error.value = ''
}

function selectTarget(value?: string | null) {
  variant.value = value ?? ''
  amount.value = exchange.value?.price == null ? '' : studioMoney.format(exchange.value.price)
  alternative.value = ''
  replace.value = false
  error.value = ''
}

async function retrieve() {
  const request = ++requestNumber.value
  pickerStatus.value = 'pending'
  try {
    const data = await $fetch<PromotionResults>('/api/admin/promotions', { query: pickerForm.value })
    if (request !== requestNumber.value) return
    picker.value = data
    if (props.mode === 'bulk' && results.value.length) {
      const latest = new Map(data.rows.map(row => [row.id, row]))
      selected.value = selected.value.map(row => checks.value.get(row.id) === 'saved' ? row : latest.get(row.id) ?? row).filter(row => !blocked(row))
      replace.value = false
    }
    pickerStatus.value = 'success'
  } catch {
    if (request === requestNumber.value) pickerStatus.value = 'error'
  }
}
watch(terms, value => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { page.value = 1; query.value = value.trim(); void retrieve() }, 220)
})
watch(modeIsPicker, active => { if (active && !picker.value) void retrieve() }, { immediate: true })

const proposed = computed(() => {
  if (!exchange.value || props.mode === 'remove') return null
  if (method.value === 'fixed') {
    const value = studioAmount(amount.value)
    return validPromotion(exchange.value.regular, value) ? value : null
  }
  const points = promotionBasisPoints(alternative.value)
  return points === null ? null : promotionPrice(exchange.value.regular, points)
})
const conversion = computed(() => proposed.value !== null && exchange.value
  ? promotionPercent(exchange.value.regular, proposed.value) : null)
const batch = computed(() => selected.value.map(item => {
  const points = promotionBasisPoints(alternative.value)
  return { item, price: points === null ? null : promotionPrice(item.target.regular, points) }
}))
const replacing = computed(() => props.mode === 'bulk'
  ? batch.value.filter(({ item, price }) => item.target.price !== null && item.target.price !== price && checks.value.get(item.id) !== 'saved').length > 0
  : knownOffer.value && props.mode !== 'remove' && proposed.value !== exchange.value?.price)
const valid = computed(() => {
  if (working.value || (replacing.value && !replace.value)) return false
  if (props.mode === 'bulk') return batch.value.length > 0 && batch.value.every(row => row.price !== null)
    && batch.value.some(({ item }) => checks.value.get(item.id) !== 'saved')
  return canEdit.value && (props.mode === 'remove' ? knownOffer.value : proposed.value !== null)
})

function switchMethod(next: typeof method.value) {
  if (method.value === next) return
  if (next === 'fixed' && proposed.value !== null) amount.value = studioMoney.format(proposed.value)
  // Percent entry requires an explicit value so switching never rounds an existing fixed offer twice.
  if (next === 'percent') alternative.value = ''
  method.value = next
  error.value = ''
}

async function save() {
  if (!valid.value) return
  const items: PromotionMutation[] = props.mode === 'bulk'
    ? batch.value.filter(({ item }) => checks.value.get(item.id) !== 'saved').map(({ item, price }) => ({
      id: item.id, version: item.version, variant: null, price, replace: replace.value,
    }))
    : [{ id: product.value!.id, version: product.value!.version, variant: variant.value || null,
      price: props.mode === 'remove' ? null : proposed.value, replace: props.mode === 'remove' || replace.value }]
  error.value = ''
  working.value = true
  try {
    const response = await $fetch<{ outcomes: PromotionOutcome[] }>('/api/admin/promotions', { method: 'POST', body: { items } })
    if (response.outcomes.some(row => row.outcome === 'saved')) emit('changed')
    if (response.outcomes.every(row => row.outcome === 'saved')) { emit('saved', props.mode === 'create' && replacing.value ? 'edit' : props.mode); return }
    if (props.mode === 'bulk') {
      const incoming = response.outcomes
      results.value = [...results.value.filter(row => !incoming.some(item => item.id === row.id)), ...incoming]
      error.value = 'promotions.partial'
    } else error.value = 'promotions.outcome.' + (response.outcomes[0]?.outcome ?? 'failed')
  } catch {
    error.value = 'promotions.outcome.failed'
  } finally {
    working.value = false
  }
}

function isSelected(item: PromotionProduct) { return selected.value.some(row => row.id === item.id) }
function rate(regular: number, price: number) {
  return new Intl.NumberFormat('fr-BJ', { maximumFractionDigits: 2 }).format(promotionPercent(regular, price))
}
function browse(next: number) { page.value = next; void retrieve() }
onMounted(() => { if ($gsap && root.value) context = $gsap.context(() => {}, root.value) })
watch([method, modeIsPicker], () => {
  const node = root.value?.querySelector('.promo-method-field, .promo-picker')
  if (!context || !node || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  context.add(() => $gsap.from(node, { opacity: .67, y: 4, duration: .18, clearProps: 'opacity,transform', overwrite: true }))
}, { flush: 'post' })
onUnmounted(() => { clearTimeout(searchTimer); requestNumber.value++; context?.revert() })
</script>

<template>
  <form ref="root" class="promo-editor" @submit.prevent="save">
    <div v-if="modeIsPicker" class="promo-picker">
      <label class="promo-search">
        <Icon name="solar:magnifier-linear" aria-hidden="true" />
        <input v-model="terms" type="search" maxlength="100" :aria-label="t('promotions.pickSearch')" :placeholder="t('promotions.pickSearch')">
      </label>
      <p v-if="pickerStatus === 'pending'" class="promo-picker-state" role="status">{{ t('promotions.productLoading') }}</p>
      <div v-else-if="pickerStatus === 'error'" class="promo-picker-state" role="alert">
        {{ t('promotions.productError') }} <button type="button" class="promo-button" @click="retrieve">{{ t('studio.retry') }}</button>
      </div>
      <p v-else-if="!picker?.rows.length" class="promo-picker-state">{{ t('promotions.noProducts') }}</p>
      <template v-else>
        <ul class="promo-picker-list">
          <li v-for="item in picker.rows" :key="item.id">
            <button type="button" class="promo-picker-row" :aria-pressed="mode === 'bulk' ? isSelected(item) : undefined" :disabled="working || checks.get(item.id) === 'saved' || Boolean(blocked(item)) || (mode === 'bulk' && !isSelected(item) && selected.length >= promotionPageSize)" @click="choose(item)">
              <AdminPromotionPhoto :src="item.image" class="promo-thumb" />
              <span><strong>{{ item.name }}</strong><small>{{ item.category.name }}</small><small v-if="blocked(item)" class="promo-muted">{{ t(blocked(item)) }}</small><small v-else-if="item.offers.length" class="promo-offer-tag">{{ t('promotions.existing') }}</small></span>
              <span class="promo-picker-prices">
                <StreetPriceDisplay :amount="item.target.regular" />
                <strong v-if="item.target.price !== null"><StreetPriceDisplay :amount="item.target.price" /></strong>
              </span>
            </button>
          </li>
        </ul>
        <div v-if="page > 1 || picker.more" class="promo-pagination">
          <button type="button" class="promo-button" :disabled="page === 1" @click="browse(page - 1)">{{ t('inventory.prev') }}</button>
          <button type="button" class="promo-button" :disabled="!picker.more" @click="browse(page + 1)">{{ t('inventory.next') }}</button>
        </div>
      </template>
    </div>

    <div v-if="product && mode !== 'bulk'" class="promo-selected">
      <AdminPromotionPhoto :src="product.image" class="promo-thumb" />
      <span><strong>{{ product.name }}</strong><small>{{ product.category.name }}</small></span>
      <button v-if="mode === 'create'" type="button" class="promo-button" :disabled="working" @click="selected = []; void retrieve()">{{ t('promotions.changeProduct') }}</button>
    </div>

    <template v-if="selected.length">
      <StreetSelect v-if="mode !== 'bulk' && scopes.length > 1" appearance="native"
        :model-value="variant" :label="t('promotions.offerScope')"
        :options="scopes.map(item => ({ value: item.variant ?? '', label: item.label ?? t('promotions.baseScope') }))" :disabled="working" @update:model-value="selectTarget" />

      <p v-if="mode !== 'bulk' && exchange?.variant" class="promo-scope">{{ t('promotions.variantScope', { name: exchange.label }) }}</p>
      <p v-else-if="mode !== 'bulk' && product?.varied" class="promo-scope">{{ t('promotions.inheritedScope', exchange?.affected ?? 0) }}</p>

      <template v-if="mode !== 'remove'">
        <div v-if="mode !== 'bulk'" class="promo-method" :aria-label="t('promotions.method')" role="group">
          <button v-for="item in methods" :key="item" type="button" :aria-pressed="method === item" :disabled="working" @click="switchMethod(item)">{{ t('promotions.methodName.' + item) }}</button>
        </div>
        <div class="promo-method-field">
          <AdminStudioCurrencyInput v-if="method === 'fixed'" v-model="amount" :label="t('promotions.fixed')" :error="amount.trim() && proposed === null ? t('promotions.invalidPrice') : undefined" />
          <StreetTextInput v-else v-model="alternative" appearance="workspace" :label="t('promotions.percent')" suffix="%" inputmode="decimal" maxlength="6"
            :disabled="working || partial" :error="alternative.trim() && promotionBasisPoints(alternative) === null ? t('promotions.invalidPercent') : undefined" />
        </div>
      </template>

      <template v-if="mode === 'bulk'">
        <p class="promo-scope">{{ t('promotions.bulkScope', selected.length) }}</p>
        <ul class="promo-batch">
          <li v-for="{ item, price } in batch" :key="item.id">
            <div><strong>{{ item.name }}</strong><small v-if="item.target.price !== null">{{ t('promotions.existing') }}</small></div>
            <div><StreetPriceDisplay :amount="item.target.regular" /><strong v-if="price !== null"><StreetPriceDisplay :amount="price" /></strong>
              <small v-if="checks.has(item.id)">{{ t('promotions.outcome.' + checks.get(item.id)) }}</small>
              <small v-else-if="alternative.trim() && price === null">{{ t('promotions.invalidPrice') }}</small>
            </div>
            <button type="button" class="promo-icon" :disabled="working || checks.get(item.id) === 'saved'" :aria-label="t('promotions.removeFromBatch', { name: item.name })" @click="choose(item)"><Icon name="solar:close-circle-linear" aria-hidden="true" /></button>
          </li>
        </ul>
      </template>
      <template v-else-if="exchange">
        <div v-if="mode === 'remove'" class="promo-calculation">
          <h3>{{ t('promotions.priceAfter') }}</h3>
          <strong><StreetPriceDisplay :amount="exchange.regular" /></strong>
          <p>{{ t('promotions.removeNote') }}</p>
        </div>
        <section v-else class="promo-calculation" aria-live="polite">
          <h3>{{ t('promotions.summary') }}</h3>
          <dl>
            <div><dt>{{ t('promotions.regular') }}</dt><dd><StreetPriceDisplay :amount="exchange.regular" /></dd></div>
            <div v-if="proposed !== null"><dt>{{ t('promotions.effective') }}</dt><dd class="promo-effective"><StreetPriceDisplay :amount="proposed" /></dd></div>
            <div v-if="proposed !== null && conversion !== null"><dt>{{ t('promotions.savings') }}</dt><dd><StreetPriceDisplay :amount="exchange.regular - proposed" /> <span class="promo-offer-tag">{{ t('promotions.discount', { value: rate(exchange.regular, proposed) }) }}</span></dd></div>
          </dl>
          <p v-if="proposed === null">{{ t('promotions.calculateHint') }}</p>
        </section>
      </template>
      <label v-if="replacing" class="promo-replace"><input v-model="replace" type="checkbox" :disabled="working"> <span>{{ t('promotions.replaceConfirm') }}</span></label>
    </template>

    <div v-if="error" class="promo-feedback" data-error role="alert">
      <span>{{ t(error) }}</span>
      <button v-if="mode === 'bulk' && results.some(row => row.outcome === 'conflict')" class="promo-button" type="button" @click="retrieve">{{ t('promotions.refreshPrices') }}</button>
    </div>
    <footer v-if="selected.length" class="promo-editor-footer">
      <button class="promo-button promo-primary" :class="{ 'promo-danger': mode === 'remove' }" type="submit" :disabled="!valid">
        {{ t(working ? 'promotions.saving' : mode === 'bulk' ? 'promotions.applyBulk' : mode === 'remove' ? 'promotions.deactivate' : knownOffer ? 'promotions.save' : 'promotions.activate') }}
      </button>
    </footer>
  </form>
</template>
