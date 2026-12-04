<script setup lang="ts">
import type { gsap } from 'gsap'
import { inventoryActions, inventoryAvailability, inventoryCan, inventoryPageSize, inventorySorts, inventoryTabs, type Inventory, type InventoryAction, type InventoryProduct } from '~~/shared/admin-inventory'

definePageMeta({ layout: 'workspace', middleware: 'admin' })
const { t } = useI18n()
useSeoMeta({ title: () => t('workspace.products'), robots: 'noindex, nofollow' })
const route = useRoute()
const money = new Intl.NumberFormat('fr-BJ')
const price = (amount: number) => t('currency', { amount: money.format(amount) })
const query = (key: string) => typeof route.query[key] === 'string' ? route.query[key] : undefined
const params = computed(() => Object.fromEntries(['q', 'category', 'tab', 'availability', 'promo', 'min', 'max', 'sort', 'page']
  .flatMap(key => query(key) ? [[key, query(key)]] : [])))
const requestKey = computed(() => JSON.stringify(params.value))
const { data, error, pending, refresh } = await useAsyncData('admin-inventory', (_, { signal }) =>
  $fetch<Inventory>('/api/admin/inventory', { query: params.value, signal }), { server: false, watch: [requestKey] })

const tab = computed(() => inventoryTabs.find(key => key === query('tab')) ?? 'all')
const stats = ['all', 'online', 'draft', 'hidden', 'archived'] as const
const page = computed(() => data.value?.page ?? 1)
const pages = computed(() => Math.ceil((data.value?.matches ?? 0) / inventoryPageSize))
const numbers = computed(() => Array.from({ length: Math.min(5, pages.value) }, (_, i) => Math.max(1, Math.min(page.value - 2, pages.value - 4)) + i))
const products = computed(() => data.value?.products ?? [])
const loading = computed(() => pending.value || (!data.value && !error.value))
const mobile = ref(false)
const preferred = useCookie<'desk' | 'showroom' | null>('sneaklab-inventory-view', { default: () => null, maxAge: 31536000, sameSite: 'lax' })
const view = computed(() => preferred.value === 'showroom' ? 'showroom' : 'desk')
const table = computed(() => view.value === 'desk' && !mobile.value)
const selectionMode = ref(false)
const selection = ref<string[]>([])
const selected = computed(() => products.value.filter(product => selection.value.includes(product.id)))
const selectable = computed(() => table.value || selectionMode.value || selected.value.length > 0)
const allSelected = computed(() => products.value.length > 0 && selected.value.length === products.value.length)
const bulk = computed(() => selected.value.length ? inventoryActions.filter(action => selected.value.every(product => inventoryCan(action, product))) : [])
const search = ref(query('q') ?? '')
const feedback = ref<{ message: string; error: boolean }>()
const layer = ref<'filters' | 'product' | 'bulk' | 'confirm'>('filters')
const layerOpen = ref(false)
const anchor = shallowRef<HTMLElement | null>(null)
const layerId = useId()
const filtersId = useId()
const searchId = useId()
const product = shallowRef<InventoryProduct>()
const confirmation = shallowRef<{ action: InventoryAction; items: InventoryProduct[] }>()
const working = ref(false)
const advanced = reactive({ availability: '', promo: false, min: '', max: '', sort: 'newest' })
const categoryOptions = computed(() => [{ value: '', label: t('inventory.allCategories') },
  ...(data.value?.categories ?? []).map(item => ({ value: item.id, label: item.name }))])
const stockOptions = computed(() => [{ value: '', label: t('inventory.any') }, ...inventoryAvailability.map(value => ({ value, label: t('inventory.stock.' + value) }))])
const sortOptions = computed(() => inventorySorts.map(value => ({ value, label: t('inventory.sorts.' + value) })))
const filterCount = computed(() => ['promo', 'availability', 'min', 'max', 'sort'].filter(key => query(key)).length)
const actionIcons: Record<InventoryAction, string> = {
  publish: 'solar:check-circle-bold-duotone', hide: 'solar:eye-closed-linear', archive: 'solar:archive-linear', restore: 'solar:restart-linear',
}
const validPrice = (value: string) => !value || /^\d+$/.test(value) && Number(value) <= 2147483647
const invalidPrice = computed(() => !validPrice(advanced.min) || !validPrice(advanced.max))
const invalidRange = computed(() => !!advanced.min && !!advanced.max && Number(advanced.min) > Number(advanced.max))
const layerTitle = computed(() => {
  if (layer.value === 'product') return product.value?.name ?? ''
  if (layer.value === 'confirm' && confirmation.value) return t('inventory.actions.' + confirmation.value.action)
  return t(layer.value === 'filters' ? 'inventory.advancedTitle' : 'inventory.layers.bulk')
})
const root = useTemplateRef<HTMLElement>('root')
const { $gsap } = useNuxtApp()
let motion: gsap.Context | undefined
let entrancePlayed = false
let timer: ReturnType<typeof setTimeout> | undefined
let viewport: MediaQueryList | undefined

function updateViewport() {
  mobile.value = viewport?.matches ?? false
  layerOpen.value = false
}
function animate(selector: string, distance = 5) {
  if (!motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = root.value?.querySelector(selector)
  if (target) motion.add(() => $gsap.fromTo(target, { opacity: .8, y: distance }, {
    opacity: 1, y: 0, duration: .19, ease: 'power2.out', overwrite: true, clearProps: 'transform,opacity',
  }))
}
function animateEntrance() {
  if (entrancePlayed || loading.value) return
  entrancePlayed = true
  animate('.inventory-results', 8)
}
onMounted(() => {
  viewport = window.matchMedia('(max-width: 900px)')
  updateViewport()
  viewport.addEventListener('change', updateViewport)
  if ($gsap && root.value) motion = $gsap.context(() => {}, root.value)
  animateEntrance()
})
onUnmounted(() => {
  clearTimeout(timer)
  viewport?.removeEventListener('change', updateViewport)
  motion?.revert()
})
watch(loading, animateEntrance, { flush: 'post' })
watch(view, () => animate('.inventory-results'), { flush: 'post' })
watch(() => selected.value.length > 0, visible => { if (visible) animate('.inventory-selection') }, { flush: 'post' })
watch(feedback, () => animate('.inventory-feedback', 3), { flush: 'post' })
watch(requestKey, () => {
  clearTimeout(timer)
  search.value = query('q') ?? ''
  selection.value = []
  selectionMode.value = false
  layerOpen.value = false
  if (!working.value) feedback.value = undefined
})
watch(products, items => {
  const ids = new Set(items.map(item => item.id))
  selection.value = selection.value.filter(id => ids.has(id))
})
watch(error, failure => {
  if (failure?.statusCode === 403 || failure?.statusCode === 401) void navigateTo('/admin/connexion')
})

function change(values: Record<string, string | undefined>, reset = true, replace = false) {
  clearTimeout(timer)
  const needle = search.value.trim() || undefined
  return navigateTo({ path: '/admin/produits', query: {
    ...route.query, ...(reset || needle !== query('q') ? { page: undefined } : {}), q: needle, ...values,
  } }, { replace })
}
function schedule(value: string) {
  search.value = value
  clearTimeout(timer)
  timer = setTimeout(() => void change({ q: value.trim() || undefined }, true, true), 260)
}
function clearFilters() {
  search.value = ''
  return change({ q: undefined, category: undefined, tab: undefined, availability: undefined, promo: undefined, min: undefined, max: undefined, sort: undefined })
}
function resetAdvanced() {
  Object.assign(advanced, { availability: '', promo: false, min: '', max: '', sort: 'newest' })
}
function openLayer(kind: typeof layer.value, event: MouseEvent, item?: InventoryProduct) {
  if (working.value) return
  if (kind === 'filters') Object.assign(advanced, {
    availability: query('availability') ?? '', promo: query('promo') === '1', min: query('min') ?? '', max: query('max') ?? '', sort: query('sort') ?? 'newest',
  })
  anchor.value = event.currentTarget as HTMLElement
  product.value = item
  layer.value = kind
  layerOpen.value = true
}
function applyFilters() {
  if (invalidPrice.value || invalidRange.value) return
  layerOpen.value = false
  return change({
    availability: advanced.availability || undefined, promo: advanced.promo ? '1' : undefined,
    min: advanced.min || undefined, max: advanced.max || undefined, sort: advanced.sort === 'newest' ? undefined : advanced.sort,
  })
}
function toggle(id: string) {
  selection.value = selection.value.includes(id) ? selection.value.filter(value => value !== id) : [...selection.value, id]
}
function toggleMode() {
  if (selectionMode.value) selection.value = []
  selectionMode.value = !selectionMode.value
}
const togglePage = () => { selection.value = allSelected.value ? [] : products.value.map(item => item.id) }
const status = (item: InventoryProduct) => item.online ? 'online' : item.publication === 'published' ? 'hidden' : item.publication
const tabCount = (key: typeof inventoryTabs[number]) => data.value?.counts[key === 'all' ? 'total' : key]
const productPath = (item: InventoryProduct) => '/admin/produits/' + item.id
function ask(action: InventoryAction, items: InventoryProduct[], event?: MouseEvent) {
  if (working.value || !items.length) return
  if (event) anchor.value = event.currentTarget as HTMLElement
  confirmation.value = { action, items }
  layer.value = 'confirm'
  layerOpen.value = true
}
function closeLayer() {
  layerOpen.value = false
  void nextTick(() => {
    const target = anchor.value?.isConnected ? anchor.value : root.value?.querySelector<HTMLElement>('.inventory-search input')
    target?.focus({ preventScroll: true })
  })
}
async function mutate() {
  if (!confirmation.value || working.value) return
  const { action, items } = confirmation.value
  working.value = true
  try {
    const result = await $fetch<{ changed: number }>('/api/admin/inventory', { method: 'POST', body: { action, ids: items.map(item => item.id) } })
    feedback.value = { message: t('inventory.updated', result.changed), error: false }
    selection.value = []
    selectionMode.value = false
    closeLayer()
    clearNuxtData('workspace-dashboard')
    await refresh()
    if (data.value && Number(query('page') ?? 1) !== data.value.page) await change({ page: data.value.page > 1 ? String(data.value.page) : undefined }, false, true)
  } catch (failure) {
    const reason = (failure as { data?: { statusMessage?: string } }).data?.statusMessage
    feedback.value = { message: t(reason === 'inventory_configuration_incomplete' ? 'config.publicationIncomplete'
      : reason === 'inventory_category_hidden' ? 'inventory.categoryHidden' : reason === 'inventory_state_conflict' ? 'inventory.conflict' : 'inventory.updateError'), error: true }
    closeLayer()
    await refresh()
  } finally {
    working.value = false
  }
}
</script>

<template>
  <div ref="root" class="inventory-native">
    <header class="inventory-heading">
      <div><h1>{{ t('workspace.products') }}</h1><p>{{ t('inventory.intro') }}</p></div>
      <NuxtLink to="/admin/produits/nouveau" class="inventory-button inventory-primary inventory-new">
        <Icon name="solar:add-circle-linear" mode="svg" aria-hidden="true" />{{ t('inventory.newProduct') }}
      </NuxtLink>
    </header>

    <div class="inventory-stats" :aria-label="t('inventory.summary')">
      <dl>
        <div v-for="key in stats" :key="key" :data-state="key" :title="key === 'hidden' ? t('inventory.hiddenScope') : undefined">
          <dt><i aria-hidden="true" />{{ t(key === 'all' ? 'inventory.statTotal' : 'inventory.tabs.' + key) }}</dt>
          <dd>{{ tabCount(key) === undefined ? '—' : money.format(tabCount(key)!) }}</dd>
        </div>
      </dl>
    </div>

    <section class="inventory-work" aria-labelledby="inventory-work-title">
      <div class="inventory-toolbar">
        <div class="inventory-toolbar-heading">
          <h2 id="inventory-work-title">{{ t('inventory.catalog') }}</h2>
          <button v-if="products.length && !table" type="button" class="inventory-button inventory-secondary inventory-select-mode"
            :aria-pressed="selectionMode" :disabled="working" @click="toggleMode">
            <Icon name="solar:check-square-linear" mode="svg" aria-hidden="true" />
            {{ t(selectionMode ? 'inventory.finishSelection' : 'inventory.selectionMode') }}
          </button>
        </div>
        <div class="inventory-search">
          <Icon name="solar:magnifier-linear" mode="svg" aria-hidden="true" />
          <label :for="searchId" class="sr-only">{{ t('inventory.search') }}</label>
          <input :id="searchId" :value="search" type="search" :placeholder="t('inventory.search')" maxlength="100"
            @input="schedule(($event.target as HTMLInputElement).value)" @keydown.enter.prevent="change({}, true, true)">
          <button v-if="search" type="button" :aria-label="t('inventory.clearSearch')" @click="search = ''; change({}, true, true)">
            <Icon name="solar:close-circle-linear" mode="svg" aria-hidden="true" />
          </button>
        </div>
        <StreetSelect class="inventory-category" appearance="native" hide-label :label="t('inventory.category')"
          :model-value="query('category') ?? ''" :options="categoryOptions" :searchable="categoryOptions.length > 9"
          :display-label="mobile && !query('category') ? t('workspace.categories') : undefined"
          :disabled="!data" @update:model-value="change({ category: $event || undefined })" />
        <button type="button" class="inventory-button inventory-secondary inventory-filter" :aria-expanded="layerOpen && layer === 'filters'"
          :aria-controls="layerId" :aria-label="t('inventory.layers.filters')" @click="openLayer('filters', $event)">
          <Icon name="solar:filter-linear" mode="svg" aria-hidden="true" />
          <span class="inventory-filter-full" aria-hidden="true">{{ t('inventory.layers.filters') }}</span>
          <span class="inventory-filter-short" aria-hidden="true">{{ t('inventory.filterShort') }}</span>
          <b v-if="filterCount">{{ filterCount }}</b>
        </button>
        <div class="inventory-display" role="group" :aria-label="t('inventory.view')">
          <button v-for="layout in (['desk', 'showroom'] as const)" :key="layout" type="button" :aria-label="t('inventory.' + layout)"
            :aria-pressed="view === layout" :title="t('inventory.' + layout)" @click="preferred = layout">
            <Icon :name="layout === 'desk' ? 'solar:list-linear' : 'solar:widget-2-linear'" mode="svg" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div class="inventory-controls">
        <div class="inventory-tabs" role="group" :aria-label="t('inventory.publication')">
          <button v-for="key in stats" :key="key" type="button" :aria-pressed="tab === key" @click="change({ tab: key === 'all' ? undefined : key })">
            {{ t('inventory.tabs.' + key) }}
          </button>
        </div>
      </div>
      <p v-if="tab === 'hidden'" class="inventory-scope">{{ t('inventory.hiddenScope') }}</p>

      <div v-if="feedback" class="inventory-feedback" :role="feedback.error ? 'alert' : 'status'">
        <Icon :name="feedback.error ? 'solar:danger-circle-bold-duotone' : 'solar:check-circle-bold-duotone'" mode="svg" aria-hidden="true" />
        <span>{{ feedback.message }}</span>
        <button type="button" class="inventory-icon" :aria-label="t('foundation.controls.close')" @click="feedback = undefined">
          <Icon name="solar:close-circle-linear" mode="svg" aria-hidden="true" />
        </button>
      </div>
      <div v-if="selected.length" class="inventory-selection">
        <button type="button" class="inventory-icon" :aria-label="t('inventory.clearSelection')" :disabled="working" @click="selection = []">
          <Icon name="solar:close-circle-linear" mode="svg" aria-hidden="true" />
        </button>
        <strong>{{ t('inventory.selected', selected.length) }}</strong>
        <div v-if="bulk.length && table" class="inventory-bulk">
          <button v-for="action in bulk" :key="action" type="button" class="inventory-button inventory-secondary"
            :data-destructive="action === 'archive'" :disabled="working" @click="ask(action, selected, $event)">
            <Icon :name="actionIcons[action]" mode="svg" aria-hidden="true" />{{ t('inventory.actions.' + action) }}
          </button>
        </div>
        <button v-else-if="bulk.length" type="button" class="inventory-button inventory-secondary inventory-bulk-trigger"
          :disabled="working" @click="openLayer('bulk', $event)">{{ t('inventory.layers.bulk') }}</button>
        <span v-else class="inventory-no-common">{{ t('inventory.noCommonAction') }}</span>
      </div>
      <label v-if="selectable && !table && products.length" class="inventory-select-page">
        <input class="inventory-checkbox" type="checkbox" :checked="allSelected" :indeterminate="selected.length > 0 && !allSelected"
          :disabled="working" @change="togglePage">
        {{ t('inventory.selectPage') }}
      </label>

      <div class="inventory-results" :aria-busy="loading || working">
        <div v-if="error" role="alert" class="inventory-empty">
          <span><Icon name="solar:danger-circle-bold-duotone" mode="svg" aria-hidden="true" /></span>
          <div><strong>{{ t('inventory.error') }}</strong><p>{{ t('inventory.errorHelp') }}</p></div>
          <button type="button" class="inventory-button inventory-secondary" @click="refresh()">{{ t('admin.retry') }}</button>
        </div>
        <div v-else-if="loading" class="inventory-skeleton" :data-view="view" aria-hidden="true">
          <div v-for="i in (view === 'desk' ? 5 : 4)" :key="i"><i /><i /><i /></div>
        </div>
        <div v-else-if="!products.length" class="inventory-empty">
          <span><Icon :name="data?.counts.total ? 'solar:magnifier-linear' : 'solar:box-minimalistic-bold-duotone'" mode="svg" aria-hidden="true" /></span>
          <div><strong>{{ t(data?.counts.total ? 'inventory.noResults' : 'workspace.empty') }}</strong>
            <p>{{ t(data?.counts.total ? 'inventory.noResultsHelp' : 'inventory.emptyHelp') }}</p></div>
          <button v-if="data?.counts.total" type="button" class="inventory-button inventory-secondary" @click="clearFilters">{{ t('inventory.clearFilters') }}</button>
          <NuxtLink v-else to="/admin/produits/nouveau" class="inventory-button inventory-secondary">{{ t('inventory.createFirst') }}</NuxtLink>
        </div>
        <div v-else class="inventory-items" :data-view="view" :role="table ? 'table' : 'list'" :aria-label="t('workspace.products')">
          <div v-if="table" class="inventory-columns" role="row">
            <span role="columnheader"><input class="inventory-checkbox" type="checkbox" :aria-label="t('inventory.selectPage')"
              :checked="allSelected" :indeterminate="selected.length > 0 && !allSelected" :disabled="working" @change="togglePage"></span>
            <span role="columnheader">{{ t('inventory.product') }}</span><span role="columnheader">{{ t('inventory.category') }}</span>
            <span role="columnheader">{{ t('inventory.price') }}</span><span class="inventory-variant-heading" role="columnheader">{{ t('inventory.variantLabel') }}</span>
            <span role="columnheader">{{ t('inventory.availability') }}</span><span role="columnheader">{{ t('inventory.publication') }}</span>
            <span role="columnheader"><span class="sr-only">{{ t('inventory.layers.bulk') }}</span></span>
          </div>
          <article v-for="item in products" :key="item.id" class="inventory-row" :role="table ? 'row' : 'listitem'"
            :data-selected="selection.includes(item.id)" :data-selectable="selectable">
            <label v-if="selectable" class="inventory-mark" :role="table ? 'cell' : undefined">
              <input class="inventory-checkbox" type="checkbox" :checked="selection.includes(item.id)" :disabled="working"
                :aria-label="t('inventory.select', { name: item.name })" @change="toggle(item.id)">
            </label>
            <div class="inventory-identity" :role="table ? 'cell' : undefined">
              <AdminInventoryCover :src="item.image" />
              <div class="inventory-name">
                <NuxtLink :to="productPath(item)" :title="item.name">{{ item.name }}</NuxtLink>
                <small><span class="inventory-reference">{{ item.reference }}</span><span class="inventory-short-category">{{ item.category }}</span></small>
              </div>
            </div>
            <span class="inventory-row-category" :role="table ? 'cell' : undefined">{{ item.category }}</span>
            <div class="inventory-price" :role="table ? 'cell' : undefined">
              <strong :data-promo="item.price < item.regular">{{ price(item.price) }}</strong>
              <del v-if="item.price < item.regular">{{ price(item.regular) }}</del>
            </div>
            <small class="inventory-variants" :role="table ? 'cell' : undefined">{{ item.variants ? t('inventory.variants', item.variants) : '—' }}</small>
            <div class="inventory-availability" :role="table ? 'cell' : undefined">
              <span class="inventory-badge" :data-status="item.availability">{{ t('inventory.stock.' + item.availability) }}</span>
            </div>
            <div class="inventory-status" :role="table ? 'cell' : undefined">
              <span class="inventory-badge" :data-status="status(item)"><i aria-hidden="true" />{{ t('workspace.states.' + status(item)) }}</span>
              <span v-if="item.promotion" class="inventory-badge" data-status="promotion">{{ t('workspace.promotionShort') }}</span>
              <span v-if="item.availability === 'unavailable' || item.availability === 'confirmation'" class="inventory-badge inventory-compact-stock"
                :data-status="item.availability">{{ t('inventory.stock.' + item.availability) }}</span>
            </div>
            <div class="inventory-row-action" :role="table ? 'cell' : undefined">
              <button type="button" class="inventory-icon inventory-row-menu" :aria-label="t('inventory.productActions', { name: item.name })"
                :aria-expanded="layerOpen && layer === 'product' && product?.id === item.id" :aria-controls="layerId"
                :disabled="working" @click="openLayer('product', $event, item)">
                <Icon name="solar:menu-dots-linear" mode="svg" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </div>
      <nav v-if="data && data.matches > 0 && !error" class="inventory-pagination" :aria-label="t('inventory.pagination')">
        <p>{{ t('inventory.range', { first: (page - 1) * inventoryPageSize + 1, last: Math.min(page * inventoryPageSize, data.matches), total: data.matches }) }}</p>
        <div v-if="pages > 1">
          <button type="button" class="inventory-icon" :disabled="page <= 1 || loading" :aria-label="t('inventory.prev')" @click="change({ page: String(page - 1) }, false)">
            <Icon name="solar:alt-arrow-left-linear" mode="svg" aria-hidden="true" />
          </button>
          <button v-for="n in numbers" :key="n" type="button" class="inventory-icon inventory-page-number" :aria-current="n === page ? 'page' : undefined"
            :aria-label="t('inventory.pageLabel', { page: n })" @click="change({ page: String(n) }, false)">{{ n }}</button>
          <span class="inventory-page-current">{{ page }} / {{ pages }}</span>
          <button type="button" class="inventory-icon" :disabled="page >= pages || loading" :aria-label="t('inventory.next')" @click="change({ page: String(page + 1) }, false)">
            <Icon name="solar:alt-arrow-right-linear" mode="svg" aria-hidden="true" />
          </button>
        </div>
      </nav>
    </section>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId" :title="layerTitle"
      :center="layer === 'confirm' && !mobile" :desktop="!mobile && layer !== 'confirm'" :above="false"
      :variant="layer === 'filters' ? 'filters' : 'options'" appearance="shell" class="workspace-shell-layer inventory-layer">
      <form v-if="layer === 'filters'" :id="filtersId" class="inventory-filters" @submit.prevent="applyFilters">
        <StreetSelect v-model="advanced.availability" appearance="native" :label="t('inventory.availability')" :options="stockOptions" />
        <label class="inventory-filter-check">
          <span><Icon name="solar:tag-linear" mode="svg" aria-hidden="true" />{{ t('inventory.promotionOnly') }}</span>
          <input v-model="advanced.promo" class="inventory-checkbox" type="checkbox">
        </label>
        <fieldset class="inventory-price-fields">
          <legend>{{ t('inventory.priceRange') }}</legend>
          <label><span>{{ t('inventory.minimum') }}</span><span class="inventory-price-field"><input v-model="advanced.min" inputmode="numeric" maxlength="10" placeholder="0"><span>FCFA</span></span></label>
          <label><span>{{ t('inventory.maximum') }}</span><span class="inventory-price-field"><input v-model="advanced.max" inputmode="numeric" maxlength="10" placeholder="—"><span>FCFA</span></span></label>
        </fieldset>
        <StreetSelect v-model="advanced.sort" appearance="native" :label="t('inventory.sort')" :options="sortOptions" />
        <p v-if="invalidPrice || invalidRange" role="alert">{{ t(invalidPrice ? 'inventory.invalidPrice' : 'inventory.invalidRange') }}</p>
      </form>
      <div v-else-if="layer === 'product' && product" class="inventory-menu">
        <p v-if="!mobile" class="inventory-menu-name">{{ product.name }}<small>{{ product.reference }}</small></p>
        <NuxtLink class="workspace-layer-item" :to="productPath(product)" @click="layerOpen = false">
          <Icon name="solar:eye-linear" mode="svg" aria-hidden="true" />{{ t('config.detail') }}
        </NuxtLink>
        <NuxtLink v-if="product.publication !== 'archived'" class="workspace-layer-item" :to="productPath(product) + '/modifier'" @click="layerOpen = false">
          <Icon name="solar:pen-linear" mode="svg" aria-hidden="true" />{{ t('inventory.edit') }}
        </NuxtLink>
        <template v-for="action in inventoryActions" :key="action">
          <button v-if="inventoryCan(action, product)" type="button" class="workspace-layer-item" :data-destructive="action === 'archive'" @click="ask(action, [product])">
            <Icon :name="actionIcons[action]" mode="svg" aria-hidden="true" />{{ t('inventory.actions.' + action) }}
          </button>
        </template>
      </div>
      <div v-else-if="layer === 'bulk'" class="inventory-menu">
        <button v-for="action in bulk" :key="action" type="button" class="workspace-layer-item" :data-destructive="action === 'archive'" @click="ask(action, selected)">
          <Icon :name="actionIcons[action]" mode="svg" aria-hidden="true" />{{ t('inventory.actions.' + action) }}
        </button>
      </div>
      <div v-else-if="confirmation" class="inventory-confirm">
        <strong>{{ confirmation.items.length === 1 ? confirmation.items[0]?.name : t('inventory.selected', confirmation.items.length) }}</strong>
        <p>{{ t('inventory.consequences.' + confirmation.action) }}</p>
        <div class="inventory-layer-actions">
          <button type="button" class="inventory-button inventory-secondary" :disabled="working" @click="closeLayer">{{ t('inventory.cancel') }}</button>
          <button type="button" class="inventory-button" :class="confirmation.action === 'archive' ? 'inventory-danger' : 'inventory-primary'"
            :disabled="working" @click="mutate">{{ t(working ? 'inventory.working' : 'inventory.confirm') }}</button>
        </div>
      </div>
      <template #footer>
        <div class="inventory-layer-actions">
          <button type="button" class="inventory-button inventory-secondary" @click="resetAdvanced">{{ t('inventory.reset') }}</button>
          <button type="submit" :form="filtersId" class="inventory-button inventory-primary" :disabled="invalidPrice || invalidRange">{{ t('inventory.apply') }}</button>
        </div>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-inventory.css"></style>
