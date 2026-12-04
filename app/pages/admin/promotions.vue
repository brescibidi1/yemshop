<script setup lang="ts">
import type { gsap } from 'gsap'
import { promotionPercent, type PromotionProduct, type PromotionResults } from '~~/shared/promotions'

definePageMeta({ layout: 'workspace', middleware: 'admin' })
const { t } = useI18n()
const preview = String(useRuntimeConfig().public.catalogPreview) === 'true'
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const term = ref('')
const query = ref('')
const category = ref('')
const state = ref('')
const visibility = ref('')
const sort = ref('updated')
const page = ref(1)
const request = computed(() => ({ q: query.value, category: category.value, state: state.value, visibility: visibility.value, sort: sort.value, page: page.value }))
const { data, status, refresh } = useFetch<PromotionResults>('/api/admin/promotions', { key: 'admin-promotions', query: request, server: false })
const categories = computed(() => [{ value: '', label: t('promotions.allCategories') }, ...(data.value?.categories ?? []).map(item => ({ value: item.id, label: item.name }))])
const publicationOptions = computed(() => ['', 'published', 'draft', 'archived'].map(value => ({ value, label: t(value ? 'config.publication.' + value : 'promotions.allStates') })))
const visibilityOptions = computed(() => ['', 'visible', 'private'].map(value => ({ value, label: t('promotions.visibility.' + (value || 'all')) })))
const sortOptions = computed(() => ['updated', 'name', 'price-asc', 'price-desc'].map(value => ({ value, label: t('inventory.sorts.' + value) })))
const hasFilter = computed(() => Boolean(query.value || category.value || state.value || visibility.value || sort.value !== 'updated'))
const number = new Intl.NumberFormat('fr-BJ', { maximumFractionDigits: 2 })
const anchor = shallowRef<HTMLElement | null>(null)
const menuAnchor = shallowRef<HTMLElement | null>(null)
const drawer = ref(false)
const menu = ref(false)
const desktop = ref(false)
const mode = ref<'create' | 'edit' | 'remove' | 'bulk'>('create')
const active = shallowRef<PromotionProduct>()
const target = shallowRef<PromotionProduct>()
const creation = useTemplateRef<HTMLButtonElement>('creation')
const drawerId = useId()
const menuId = useId()
const editorKey = ref(0)
const notice = ref('')
let context: gsap.Context | undefined
let debounce: ReturnType<typeof setTimeout> | undefined

watch(term, value => {
  clearTimeout(debounce)
  debounce = setTimeout(() => { page.value = 1; query.value = value.trim() }, 220)
})

function reset() {
  clearTimeout(debounce)
  term.value = ''
  query.value = ''
  category.value = ''
  state.value = ''
  visibility.value = ''
  sort.value = 'updated'
  page.value = 1
}

function openEditor(event: MouseEvent, type: typeof mode.value) {
  desktop.value = matchMedia('(min-width: 901px)').matches
  anchor.value = event.currentTarget as HTMLElement
  target.value = undefined
  mode.value = type
  editorKey.value++
  notice.value = ''
  drawer.value = true
}

function openMenu(event: MouseEvent, item: PromotionProduct) {
  desktop.value = matchMedia('(min-width: 901px)').matches
  menuAnchor.value = event.currentTarget as HTMLElement
  active.value = item
  menu.value = true
}

async function fromMenu(type: 'edit' | 'remove') {
  if (!active.value || active.value.publication === 'archived') return
  menu.value = false
  target.value = active.value
  anchor.value = menuAnchor.value
  mode.value = type
  editorKey.value++
  notice.value = ''
  await nextTick()
  drawer.value = true
}

function invalidate() {
  clearNuxtData(['admin-inventory', 'workspace-dashboard'])
  void refreshNuxtData('public-products')
  return refresh().then(() => {
    if (page.value > 1 && status.value === 'success' && !data.value?.rows.length) page.value--
  })
}

async function complete(type: typeof mode.value) {
  drawer.value = false
  notice.value = 'promotions.completed.' + type
  await nextTick()
  if (anchor.value?.isConnected) anchor.value.focus({ preventScroll: true })
  else creation.value?.focus({ preventScroll: true })
}

function discount(row: PromotionProduct) {
  const offer = row.offers[0]!
  return number.format(promotionPercent(offer.regular, offer.price!))
}
function visible(row: PromotionProduct) { return row.publicEligible && row.offers.some(offer => offer.usable) }

onMounted(() => { if ($gsap && root.value) context = $gsap.context(() => {}, root.value) })
watch([data, notice], () => {
  if (!root.value || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const nodes = root.value.querySelectorAll('.promo-card, .promo-notice')
  if (nodes.length) context.add(() => $gsap.from(nodes, { y: 5, opacity: .75, duration: .17, stagger: .018, overwrite: true, clearProps: 'opacity,transform' }))
}, { flush: 'post' })
onUnmounted(() => { clearTimeout(debounce); context?.revert() })
</script>

<template>
  <div ref="root" class="promo-workspace street-objects">
    <header class="promo-header">
      <div><h1>{{ t('workspace.promotions') }}</h1><p>{{ t('promotions.intro') }}</p></div>
      <button ref="creation" class="promo-button promo-primary" type="button" aria-haspopup="dialog" @click="openEditor($event, 'create')">
        <Icon name="solar:add-square-linear" aria-hidden="true" />{{ t('promotions.new') }}
      </button>
    </header>

    <section v-if="data" class="promo-stats" :aria-label="t('promotions.stats')">
      <dl>
        <div><Icon name="solar:tag-bold-duotone" aria-hidden="true" /><dt>{{ t('promotions.configured') }}</dt><dd>{{ data.stats.products }}</dd></div>
        <div><Icon name="solar:shop-linear" aria-hidden="true" /><dt>{{ t('promotions.exposed') }}</dt><dd>{{ data.stats.visible }}</dd></div>
        <div :title="t('promotions.averageNote')"><Icon name="solar:calculator-linear" aria-hidden="true" /><dt>{{ t('promotions.average') }}</dt><dd>{{ data.stats.average === null ? '—' : number.format(data.stats.average) + ' %' }}</dd></div>
      </dl>
    </section>

    <p v-if="notice" class="promo-feedback promo-notice" role="status"><Icon name="solar:check-circle-bold-duotone" aria-hidden="true" />{{ t(notice) }}</p>

    <section class="promo-work" :aria-label="t('promotions.gallery')">
      <div class="promo-gallery-heading">
        <h2>{{ t('promotions.gallery') }}</h2>
        <button class="promo-button" type="button" aria-haspopup="dialog" @click="openEditor($event, 'bulk')">
          <Icon name="solar:layers-linear" aria-hidden="true" />{{ t('promotions.bulk') }}
        </button>
      </div>
      <div class="promo-toolbar">
        <label class="promo-search"><Icon name="solar:magnifier-linear" aria-hidden="true" /><input v-model="term" maxlength="100" type="search" :aria-label="t('promotions.search')" :placeholder="t('promotions.search')"></label>
        <StreetSelect :model-value="category" appearance="native" hide-label :label="t('promotions.category')" :options="categories" @update:model-value="category = $event ?? ''; page = 1" />
        <StreetSelect :model-value="state" appearance="native" hide-label :label="t('promotions.state')" :options="publicationOptions" @update:model-value="state = $event ?? ''; page = 1" />
        <StreetSelect :model-value="visibility" appearance="native" hide-label :label="t('promotions.visibilityLabel')" :options="visibilityOptions" @update:model-value="visibility = $event ?? ''; page = 1" />
        <StreetSelect :model-value="sort" appearance="native" hide-label :label="t('inventory.sort')" :options="sortOptions" @update:model-value="sort = $event ?? 'updated'; page = 1" />
        <button v-if="hasFilter" class="promo-icon" type="button" :aria-label="t('inventory.clearFilters')" :title="t('inventory.clearFilters')" @click="reset"><Icon name="solar:restart-linear" aria-hidden="true" /></button>
      </div>

      <div v-if="status === 'pending' || status === 'idle'" class="promo-empty" role="status"><span class="studio-loader" aria-hidden="true" /><p>{{ t('promotions.loading') }}</p></div>
      <div v-else-if="status === 'error'" class="promo-empty" role="alert">
        <Icon name="solar:danger-circle-bold-duotone" aria-hidden="true" /><p>{{ t('promotions.loadError') }}</p><button class="promo-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
      </div>
      <div v-else-if="!data?.rows.length" class="promo-empty">
        <Icon name="solar:tag-bold-duotone" aria-hidden="true" /><h3>{{ t(hasFilter ? 'promotions.noResults' : 'promotions.empty') }}</h3>
        <p v-if="!hasFilter">{{ t('promotions.emptyHint') }}</p>
        <button class="promo-button" type="button" @click="hasFilter ? reset() : openEditor($event, 'create')">{{ t(hasFilter ? 'inventory.clearFilters' : 'promotions.new') }}</button>
      </div>
      <template v-else>
        <div class="promo-gallery">
          <article v-for="row in data.rows" :key="row.id" class="promo-card">
            <div class="promo-art">
              <AdminPromotionPhoto :src="row.image" />
              <span class="promo-offer-tag">{{ t('promotions.discount', { value: discount(row) }) }}</span>
              <button class="promo-icon promo-more" type="button" :aria-label="t('inventory.productActions', { name: row.name })" :aria-expanded="menu && active?.id === row.id" :aria-controls="menuId" @click="openMenu($event, row)"><Icon name="solar:menu-dots-bold-duotone" aria-hidden="true" /></button>
            </div>
            <div class="promo-card-body">
              <p class="promo-card-category">{{ row.category.name }}</p>
              <h3><NuxtLink :to="'/admin/produits/' + row.id">{{ row.name }}</NuxtLink></h3>
              <div class="promo-card-prices">
                <strong><StreetPriceDisplay :amount="row.offers[0]!.price!" /></strong>
                <del><StreetPriceDisplay :amount="row.offers[0]!.regular" /></del>
              </div>
              <p v-if="row.varied" class="promo-card-scope">{{ row.offers[0]!.label ?? t('promotions.inheritedLabel') }}<span v-if="row.offers.length > 1"> · {{ t('promotions.otherOffers', row.offers.length - 1) }}</span></p>
              <div class="promo-card-states">
                <span class="promo-state" :data-visible="visible(row) || undefined">{{ t(visible(row) ? 'promotions.visibility.visible' : 'config.publication.' + row.publication) }}</span>
                <span v-if="row.availability === 'unavailable' || !row.offers.some(item => item.usable)" class="promo-muted">{{ t('promotions.offerUnavailable') }}</span>
                <span v-else-if="row.publication === 'published' && !row.category.visible" class="promo-muted">{{ t('promotions.categoryHidden') }}</span>
              </div>
            </div>
          </article>
        </div>
        <div v-if="page > 1 || data.more" class="promo-pagination">
          <button type="button" class="promo-button" :disabled="page === 1" @click="page--">{{ t('inventory.prev') }}</button>
          <button type="button" class="promo-button" :disabled="!data.more" @click="page++">{{ t('inventory.next') }}</button>
        </div>
      </template>
    </section>

    <AdminWorkspaceLayer v-model="menu" v-model:anchor="menuAnchor" :desktop="desktop" :above="false" appearance="shell" variant="options"
      class="workspace-shell-layer promo-layer promo-menu" :label="menuId" :title="t('promotions.actions')">
      <div v-if="active" class="workspace-layer-section">
        <button v-if="active.publication !== 'archived'" class="workspace-layer-item" type="button" @click="fromMenu('edit')"><Icon name="solar:pen-linear" aria-hidden="true" />{{ t('promotions.edit') }}</button>
        <NuxtLink class="workspace-layer-item" :to="'/admin/produits/' + active.id" @click="menu = false"><Icon name="solar:box-minimalistic-linear" aria-hidden="true" />{{ t('promotions.viewProduct') }}</NuxtLink>
        <NuxtLink v-if="active.publication !== 'archived'" class="workspace-layer-item" :to="'/admin/produits/' + active.id + '/modifier'" @click="menu = false"><Icon name="solar:document-text-linear" aria-hidden="true" />{{ t('inventory.edit') }}</NuxtLink>
        <NuxtLink v-if="active.publicEligible && !preview" class="workspace-layer-item" :to="'/produits/' + active.slug" @click="menu = false"><Icon name="solar:shop-linear" aria-hidden="true" />{{ t('workspace.viewStore') }}</NuxtLink>
        <button v-if="active.publication !== 'archived'" class="workspace-layer-item promo-destructive" type="button" @click="fromMenu('remove')"><Icon name="solar:close-circle-linear" aria-hidden="true" />{{ t('promotions.deactivate') }}</button>
      </div>
    </AdminWorkspaceLayer>

    <AdminWorkspaceLayer v-model="drawer" v-model:anchor="anchor" :desktop="false" :above="false" appearance="shell" variant="filters"
      class="workspace-shell-layer promo-layer promo-drawer" :label="drawerId" :title="t('promotions.editor.' + mode)">
      <AdminPromotionEditor v-if="drawer" :key="editorKey" :mode="mode" :initial="target" @changed="invalidate" @saved="complete" />
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-promotions.css"></style>
