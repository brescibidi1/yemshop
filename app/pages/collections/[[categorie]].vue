<script setup lang="ts">
import type { gsap } from 'gsap'
import { isCatalogRequestPending, pieceMatchesCategory, useCatalogRetry } from '~/composables/useShopCatalog'
import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'
import { facetKeys, filterCatalog, normalizePrice, orderCatalog, paginationItems, priceBounds } from '~/utils/catalog'
import type { CatalogFilters } from '~/utils/catalog'

definePageMeta({ key: route => route.path })
const { t, formatPrice } = useShopText()
const route = useRoute()
const { origin } = useRequestURL()
const { $gsap, $flip } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const toolbar = useTemplateRef<HTMLElement>('toolbar')
const grid = useTemplateRef<HTMLElement>('grid')
const sidebar = useTemplateRef<HTMLElement>('sidebar')
const { data: categories, error: categoryError, status: categoryStatus, refresh: refreshCategories } = await useShopCategories()
const slug = computed(() => (typeof route.params.categorie === 'string' && route.params.categorie) || '')
const category = computed(() => categories.value?.find(item => item.slug === slug.value))
if (slug.value && !category.value && !categoryError.value && import.meta.client) await refreshCategories()
if (slug.value && !category.value && categoryStatus.value === 'success') {
  throw createError({ statusCode: 404, message: t('publicCategories.missing'), fatal: true })
}
watch(category, (value, previous) => {
  if (!value && previous && categoryStatus.value === 'success') void navigateTo(storefront.collections, { replace: true })
})
const title = computed(() => category.value?.heroTitle || category.value?.name || t('collections.title'))
const description = computed(() => {
  if (category.value) {
    const placeholder = t('navigation.collectionDescriptions.wallets')
    return [category.value.heroDescription, category.value.description].find(value => value?.trim() && value.trim() !== placeholder) || undefined
  }
  if (slug.value) return undefined
  return ['results', 'filters'].includes(catalogState.value) ? t('collections.description') : t('catalogStates.catalog.banner')
})
const { data: catalog, error: catalogError, status: catalogStatus, refresh: refreshCatalog } = await useShopCatalog()
const { retrying, retry } = useCatalogRetry(
  () => categoryError.value ? refreshCategories() : undefined,
  () => catalogError.value ? refreshCatalog() : undefined,
)
async function retryCatalog() {
  await retry()
  if (slug.value && !category.value && categoryStatus.value === 'success') {
    await showError({ statusCode: 404, message: t('publicCategories.missing') })
  }
}
const source = computed(() => (catalog.value?.products ?? []).filter(piece =>
  category.value ? pieceMatchesCategory(piece, category.value)
    : categories.value?.some(item => pieceMatchesCategory(piece, item))))
const bounds = computed(() => priceBounds(source.value))
const pageSize = 6
const drawer = ref(false)
const draft = ref<CatalogFilters>({})
const option = (value: string, label = value) => ({ value, label })
const clothingOrder = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const filters = computed(() => {
  const sizes = [...new Set(source.value.flatMap(piece => piece.sizes))]
  const numeric = (size: string) => /^\d+(?:[.,]\d+)?$/.test(size)
  const clothingRank = (size: string) => {
    const rank = clothingOrder.indexOf(size.toUpperCase())
    return rank < 0 ? clothingOrder.length : rank
  }
  return [
    { key: 'famille' as const, label: t('collections.categoryFilter'), options: category.value ? [] : (categories.value ?? []).map(item => option(catalog.value?.mode === 'preview' ? item.previewKey ?? item.id : item.id, item.name)) },
    { key: 'pointure' as const, label: t('product.shoeSize'), options: sizes.filter(numeric).sort((a, b) => Number(a.replace(',', '.')) - Number(b.replace(',', '.'))).map(size => option(size)) },
    { key: 'taille' as const, label: t('product.size'), options: sizes.filter(size => !numeric(size)).sort((a, b) => clothingRank(a) - clothingRank(b) || a.localeCompare(b)).map(size => option(size)) },
    { key: 'couleur' as const, label: t('commerce.color'), options: [...new Set(source.value.flatMap(piece => piece.colors ?? []))].map(color => option(color)) },
    { key: 'disponibilite' as const, label: t('commerce.availability'), options: [...new Set(source.value.flatMap(piece => piece.availability ? [piece.availability] : []))].map(state => option(state, t('commerce.' + state))) },
  ].filter(filter => filter.options.length)
})
function contextualFilters(values: CatalogFilters) {
  if (!values.famille) return filters.value
  const scoped = filterCatalog(source.value, { famille: values.famille })
  return filters.value.map(filter => ({
    ...filter,
    options: filter.key === 'famille' ? filter.options : filter.options.filter(item =>
      item.value === values[filter.key] || filterCatalog(scoped, { [filter.key]: item.value }).length > 0),
  })).filter(filter => filter.options.length)
}
const filterable = computed(() => Boolean(source.value.length) && catalogState.value !== 'loading' && catalogState.value !== 'failure'
  && (filters.value.length > 0 || bounds.value.max > bounds.value.min))
const sortOptions = computed(() => [
  ...['default', 'asc', 'desc'].map(value => option(value, t('shop.sortOptions.' + value))),
  ...(source.value.length && source.value.every(piece => piece.addedAt && Number.isFinite(Date.parse(piece.addedAt))) ? [option('recent', t('commerce.recent'))] : []),
])
const sort = computed(() => sortOptions.value.find(item => item.value === route.query.tri)?.value ?? 'default')
function queryPrice(value: unknown) {
  return typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : undefined
}
const selected = computed<CatalogFilters>(() => {
  const values: CatalogFilters = {
    min: queryPrice(route.query.min) ?? (route.query.prix === 'over' ? 15000 : undefined),
    max: queryPrice(route.query.max) ?? (route.query.prix === 'under' ? 14999 : undefined),
  }
  for (const filter of filters.value) values[filter.key] = filter.options.find(item => item.value === route.query[filter.key])?.value
  return normalizePrice(values, bounds.value)
})
function activeCount(values: CatalogFilters) {
  return facetKeys.filter(key => values[key]).length + Number(values.min !== undefined || values.max !== undefined)
}
const chips = computed(() => {
  const values = selected.value
  const items = filters.value.flatMap(filter => {
    const match = filter.options.find(item => item.value === values[filter.key])
    return match ? [{ key: filter.key as string, label: match.label, clear: { [filter.key]: undefined } }] : []
  })
  if (values.min !== undefined || values.max !== undefined) {
    items.unshift({ key: 'prix', label: `${formatPrice(values.min ?? bounds.value.min)} – ${formatPrice(values.max ?? bounds.value.max)}`, clear: { min: undefined, max: undefined } })
  }
  return items
})
const categoryCounts = computed(() => {
  const counts: Record<string, number> = {}
  for (const piece of filterCatalog(source.value, { ...selected.value, famille: undefined })) {
    const key = piece.categoryId ?? piece.category
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
})
const results = computed(() => orderCatalog(filterCatalog(source.value, selected.value), sort.value))
const catalogState = computed(() => {
  if (retrying.value) return 'loading'
  if (categoryError.value || catalogError.value) return 'failure'
  if (isCatalogRequestPending(catalog.value, catalogStatus.value) || isCatalogRequestPending(categories.value, categoryStatus.value)) return 'loading'
  if (results.value.length) return 'results'
  if (source.value.length) return 'filters'
  return category.value ? 'category' : 'catalog'
})
useSeoMeta({ title: () => t('collections.seoTitle', { category: title.value }), description, ogDescription: description, ogImage: () => category.value?.image ? new URL(category.value.image, origin).href : undefined })
useHead(() => ({ link: [{ rel: 'canonical', href: origin + (category.value ? categoryHref(category.value) : storefront.collections) }] }))

async function resetEmptyFilters() {
  await update({})
  await nextTick()
  toolbar.value?.querySelector<HTMLElement>('[data-catalog-count]')?.focus({ preventScroll: true })
}
const draftCount = computed(() => filterCatalog(source.value, draft.value).length)
const pages = computed(() => Math.ceil(results.value.length / pageSize))
const page = computed(() => Math.max(1, Math.min(pages.value, queryPrice(route.query.page) ?? 1)))
const visible = computed(() => results.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const numbers = computed(() => paginationItems(page.value, pages.value))

function update(change: CatalogFilters, order = sort.value) {
  const values = normalizePrice(change, bounds.value)
  const query = { ...route.query, min: values.min, max: values.max, tri: order === 'default' ? undefined : order, prix: undefined, page: undefined }
  for (const key of facetKeys) Object.assign(query, { [key]: values[key] })
  return navigateTo({ path: route.path, query, hash: route.hash })
}
function pageLink(number: number) {
  return { path: route.path, query: { ...route.query, page: number > 1 ? number : undefined }, hash: route.hash }
}
function openFilters() {
  draft.value = { ...selected.value }
  drawer.value = true
}
async function applyFilters() {
  await update(draft.value)
  drawer.value = false
}

let context: gsap.Context | undefined
let observer: ResizeObserver | undefined
let viewport: VisualViewport | null
let motion: MediaQueryList | undefined
let desktop: MediaQueryList | undefined
let headerHeight = 0
let sidebarHeight = 0
let stickyOffset = 0
let previousScroll = 0
let stickyFrame: number | undefined

function syncSticky() {
  stickyFrame = undefined
  const element = sidebar.value
  const scroll = Math.max(0, window.scrollY)
  const delta = scroll - previousScroll
  previousScroll = scroll
  if (!element || !desktop?.matches) {
    stickyOffset = headerHeight + 16
    return
  }

  const top = headerHeight + 16
  const bottom = Math.min(top, window.innerHeight - sidebarHeight - 16)
  // Keep the panel at its document position during a reversal, until the other edge reaches its inset.
  stickyOffset = Math.max(bottom, Math.min(top, stickyOffset - delta))
  const offset = `${stickyOffset}px`
  if (element.style.getPropertyValue('--catalog-sidebar-top') !== offset) element.style.setProperty('--catalog-sidebar-top', offset)
}
function scheduleSticky() {
  if (stickyFrame === undefined) stickyFrame = requestAnimationFrame(syncSticky)
}
watch(sidebar, (element, previous) => {
  if (!observer) return
  if (previous) observer.unobserve(previous)
  if (element) observer.observe(element)
  sidebarHeight = element?.offsetHeight ?? 0
  scheduleSticky()
}, { flush: 'post' })

function syncViewport() {
  root.value?.style.setProperty('--catalog-sheet-height', `${viewport?.height ?? window.innerHeight}px`)
  root.value?.style.setProperty('--catalog-sheet-top', `${viewport?.offsetTop ?? 0}px`)
}
function closeOnDesktop() {
  if (desktop?.matches) drawer.value = false
  stickyOffset = headerHeight + 16
  previousScroll = Math.max(0, window.scrollY)
  scheduleSticky()
}
function animateEntrance() {
  if (!context || motion?.matches) return
  context.add(() => {
    const entrance = $gsap.timeline({ defaults: { ease: 'power2.out', overwrite: 'auto', clearProps: 'opacity,transform' } })
      .fromTo('[data-catalog-copy]', { y: 12, opacity: .45 }, { y: 0, opacity: 1, duration: .38, stagger: .05 })
      .fromTo('[data-catalog-art]', { x: 19, opacity: .5 }, { x: 0, opacity: 1, duration: .5, stagger: .06 }, .04)
    if (toolbar.value) entrance.fromTo(toolbar.value, { y: 6, opacity: .65 }, { y: 0, opacity: 1, duration: .28 }, .17)
  })
}
let layout: ReturnType<typeof $flip.getState> | undefined
let gridAnimation: gsap.core.Timeline | undefined
let ghosts: HTMLElement[] = []

function clearGhosts() {
  for (const ghost of ghosts) {
    $gsap.killTweensOf(ghost)
    ghost.remove()
  }
  ghosts = []
}

function resetFilters(target: 'desktop' | 'toolbar' | 'draft', event: MouseEvent) {
  const scope = (event.currentTarget as HTMLElement).closest(target === 'draft' ? '.catalog-dialog' : '.catalog-layout')
  const heading = scope?.querySelector(target === 'draft' ? '.overlay-heading h2' : '[data-catalog-count]')
  if (heading && context && !motion?.matches) {
    context.add(() => { $gsap.fromTo(heading, { x: -3 }, { x: 0, duration: .19, overwrite: 'auto', clearProps: 'transform' }) })
  }
  if (target === 'draft') draft.value = {}
  else void update({}, target === 'toolbar' ? 'default' : sort.value)
}

watch(() => visible.value.map(piece => piece.id), (ids, previous) => {
  if (!context || !$flip || motion?.matches || !grid.value || ids.join() === previous.join()) return
  const surface = grid.value
  clearGhosts()
  const cards = [...surface.querySelectorAll<HTMLElement>(':scope > [data-flip-id]')]
  layout = $flip.getState(cards, { simple: true })
  if (!ids.length) return
  const nextIds = new Set(ids)
  const frame = surface.getBoundingClientRect()
  for (const card of cards) {
    if (nextIds.has(card.dataset.flipId ?? '')) continue
    const { left, top, width, height } = card.getBoundingClientRect()
    const ghost = card.cloneNode(true) as HTMLElement
    ghost.removeAttribute('data-flip-id')
    ghost.inert = true
    ghost.setAttribute('aria-hidden', 'true')
    Object.assign(ghost.style, {
      position: 'absolute', pointerEvents: 'none', left: `${left - frame.left}px`, top: `${top - frame.top}px`,
      width: `${width}px`, height: `${height}px`, margin: '0', zIndex: '1', transform: 'none',
    })
    surface.append(ghost)
    ghosts.push(ghost)
  }
}, { flush: 'pre' })

function animateResults() {
  if (!context || motion?.matches) return
  const state = layout
  layout = undefined
  context.add(() => {
    if (state && grid.value) {
      const cards = grid.value.querySelectorAll<HTMLElement>(':scope > [data-flip-id]')
      gridAnimation = $flip.from(state, {
        targets: cards, simple: true, duration: .26, ease: 'power2.out',
        onEnter: elements => $gsap.fromTo(elements, { opacity: 0 }, { opacity: 1, duration: .21, clearProps: 'opacity' }),
      })
      if (ghosts.length) $gsap.to(ghosts, { opacity: 0, duration: .15, onComplete: clearGhosts })
    } else {
      $gsap.fromTo('[data-catalog-results]', { opacity: .72 }, { opacity: 1, duration: .2, overwrite: 'auto', clearProps: 'opacity' })
    }
  })
}

watch(() => results.value.length, () => {
  const counter = toolbar.value?.querySelector('[data-catalog-count]')
  if (!context || motion?.matches || !counter) return
  context.add(() => {
    $gsap.fromTo(counter, { y: 3, opacity: .58 }, { y: 0, opacity: 1, duration: .2, overwrite: true, clearProps: 'opacity,transform' })
  })
}, { flush: 'post' })
function enterChip(element: Element, done: () => void) {
  if (!context || motion?.matches) { done(); return }
  context.add(() => { $gsap.fromTo(element, { y: 4, opacity: 0 }, { y: 0, opacity: 1, duration: .18, clearProps: 'opacity,transform', onComplete: done }) })
}
function leaveChip(element: Element, done: () => void) {
  if (!context || motion?.matches) { done(); return }
  context.add(() => { $gsap.to(element, { y: -3, opacity: 0, duration: .13, overwrite: true, onComplete: done }) })
}
onMounted(() => {
  const header = document.querySelector('.commerce-header')
  const resize = () => {
    headerHeight = header?.getBoundingClientRect().height ?? 0
    sidebarHeight = sidebar.value?.offsetHeight ?? 0
    if (header) root.value?.style.setProperty('--catalog-header', `${headerHeight}px`)
    scheduleSticky()
  }
  observer = new ResizeObserver(resize)
  if (header) observer.observe(header)
  if (sidebar.value) observer.observe(sidebar.value)
  resize()
  window.addEventListener('scroll', scheduleSticky, { passive: true })
  window.addEventListener('resize', scheduleSticky)
  viewport = window.visualViewport
  viewport?.addEventListener('resize', syncViewport)
  viewport?.addEventListener('scroll', syncViewport)
  syncViewport()
  desktop = window.matchMedia('(min-width: 1200px)')
  desktop.addEventListener('change', closeOnDesktop)
  closeOnDesktop()
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if ($gsap && root.value) context = $gsap.context(() => {}, root.value)
  animateEntrance()
})
onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('scroll', scheduleSticky)
  window.removeEventListener('resize', scheduleSticky)
  if (stickyFrame !== undefined) cancelAnimationFrame(stickyFrame)
  viewport?.removeEventListener('resize', syncViewport)
  viewport?.removeEventListener('scroll', syncViewport)
  desktop?.removeEventListener('change', closeOnDesktop)
  gridAnimation?.kill()
  clearGhosts()
  context?.revert()
})
watch(() => route.path, animateEntrance, { flush: 'post' })
watch(() => visible.value.map(piece => piece.id).join(), animateResults, { flush: 'post' })
watch(() => route.query.page, () => {
  if (toolbar.value && toolbar.value.getBoundingClientRect().top < (root.value?.querySelector('.catalog-hero')?.getBoundingClientRect().height ?? 240)) {
    toolbar.value.scrollIntoView({ block: 'start', behavior: motion?.matches ? 'instant' : 'smooth' })
  }
}, { flush: 'post' })
</script>

<template>
  <main ref="root" class="catalog-page">
    <CatalogHero :title="title" :description="description" :category="category" />
    <div class="street-container catalog-layout" :class="{ 'catalog-has-filters': filterable }">
      <aside v-if="filterable" ref="sidebar" class="catalog-sidebar" data-retail-surface="dark" :aria-label="t('shop.filters')">
        <div class="catalog-filter-header">
          <h2><Icon name="ph:sliders-horizontal-bold" aria-hidden="true" />{{ t('collections.filters') }}<span v-if="chips.length">{{ chips.length }}</span></h2>
          <button v-if="chips.length" type="button" @click="resetFilters('desktop', $event)">{{ t('shop.reset') }}</button>
        </div>
        <CatalogFilterGroups :filters="contextualFilters(selected)" :values="selected" :bounds="bounds" :category-counts="categoryCounts" @change="values => update({ ...selected, ...values })" />
      </aside>

      <section class="catalog-commercial" :aria-label="title">
        <div v-if="catalogState === 'results' || catalogState === 'filters'" ref="toolbar" class="catalog-toolbar" data-catalog-moment>
          <p v-if="catalogState === 'results'" role="status" tabindex="-1" data-catalog-count>{{ t('collections.count', results.length) }}</p>
          <div class="catalog-toolbar-actions">
            <button v-if="filterable" class="catalog-filter-trigger" type="button" aria-haspopup="dialog" aria-controls="catalog-filters" @click="openFilters">
              <Icon name="ph:sliders-horizontal-bold" aria-hidden="true" />{{ t('collections.filters') }}<span v-if="chips.length">{{ chips.length }}</span>
            </button>
            <StreetSelect v-if="source.length" class="catalog-sort" appearance="catalog" :label="t('shop.sort')" :options="sortOptions" :model-value="sort" @update:model-value="update(selected, $event)" />
          </div>
        </div>
        <TransitionGroup v-if="catalogState === 'results' || catalogState === 'filters'" tag="div" class="catalog-chips" :css="false" @enter="enterChip" @leave="leaveChip">
          <button v-for="chip in chips" :key="chip.key" type="button" :aria-label="t('commerce.removeFilter', { label: chip.label })" @click="update({ ...selected, ...chip.clear })">{{ chip.label }} <Icon name="ph:x-bold" aria-hidden="true" /></button>
          <button v-if="chips.length || sort !== 'default'" key="reset" type="button" class="catalog-reset" @click="resetFilters('toolbar', $event)">{{ t('shop.reset') }}</button>
        </TransitionGroup>
        <div v-if="catalogState === 'results'" ref="grid" class="catalog-products" data-catalog-results>
          <CatalogCard v-for="piece in visible" :key="piece.id" :piece="piece" :data-flip-id="piece.id" variant="catalog" />
        </div>
        <ShopCatalogState v-else-if="catalogState === 'loading'" state="loading" data-catalog-results />
        <ShopCatalogState v-else :state="catalogState" :has-categories="Boolean(categories?.length)" data-catalog-results>
          <StreetButton v-if="catalogState === 'failure'" size="small" @click="retryCatalog">{{ t('catalogStates.failure.action') }}</StreetButton>
          <StreetButton v-else-if="catalogState === 'filters'" size="small" @click="resetEmptyFilters">{{ t('catalogStates.resetFilters') }}</StreetButton>
          <NuxtLink v-else-if="catalogState === 'category'" :to="storefront.collections" class="street-action" data-size="small">
            {{ t('catalogStates.category.action') }} <Icon name="ph:arrow-up-right" aria-hidden="true" />
          </NuxtLink>
          <NuxtLink v-else :to="{ path: storefront.home, hash: categories?.length ? '#home-categories' : undefined }" class="street-action" data-size="small">
            {{ t(categories?.length ? 'catalogStates.catalog.action' : 'catalogStates.catalog.home') }}
          </NuxtLink>
          <template #discovery>
            <nav v-if="catalogState === 'catalog' && categories?.length" class="catalog-discovery" :aria-label="t('collections.navigation')">
              <ul><li v-for="item in categories" :key="item.id"><NuxtLink :to="categoryHref(item)">{{ item.name }}</NuxtLink></li></ul>
            </nav>
          </template>
        </ShopCatalogState>
        <nav v-if="catalogState === 'results' && pages > 1" class="catalog-pagination" :aria-label="t('commerce.pagination')">
          <NuxtLink v-if="page > 1" :to="pageLink(page - 1)" aria-current="false" :aria-label="t('collections.previousPage')"><Icon name="ph:arrow-left-bold" aria-hidden="true" /></NuxtLink>
          <button v-else type="button" disabled :aria-label="t('collections.previousPage')"><Icon name="ph:arrow-left-bold" aria-hidden="true" /></button>
          <template v-for="number in numbers" :key="number">
            <NuxtLink v-if="typeof number === 'number'" :to="pageLink(number)" :aria-label="t('collections.pageNumber', { page: number })" :aria-current="number === page ? 'page' : 'false'">{{ number }}</NuxtLink>
            <span v-else aria-hidden="true">…</span>
          </template>
          <NuxtLink v-if="page < pages" :to="pageLink(page + 1)" aria-current="false" :aria-label="t('collections.nextPage')"><Icon name="ph:arrow-right-bold" aria-hidden="true" /></NuxtLink>
          <button v-else type="button" disabled :aria-label="t('collections.nextPage')"><Icon name="ph:arrow-right-bold" aria-hidden="true" /></button>
        </nav>
      </section>
    </div>

    <StreetDialog v-model="drawer" id="catalog-filters" placement="bottom" :title="t('collections.filters')" class="catalog-dialog" data-retail-surface="dark">
      <template #title>{{ t('collections.filters') }} <span v-if="activeCount(draft)" class="catalog-draft-count">{{ activeCount(draft) }}</span></template>
      <CatalogFilterGroups :key="category?.id || 'all'" :filters="contextualFilters(draft)" :values="draft" :bounds="bounds" @change="values => draft = normalizePrice({ ...draft, ...values }, bounds)" />
      <template #actions>
        <StreetButton variant="ghost" @click="resetFilters('draft', $event)">{{ t('shop.reset') }}</StreetButton>
        <StreetButton variant="accent" @click="applyFilters">{{ t('collections.showResults', draftCount) }}</StreetButton>
      </template>
    </StreetDialog>
  </main>
</template>

<style scoped>
.catalog-page { --catalog-header:7rem; --catalog-sticky-top:calc(var(--catalog-header) + 1rem); background:var(--street-cream); color:var(--street-text); }
.catalog-layout { padding-block:clamp(1rem,2.8vw,2.25rem) clamp(3rem,6vw,5rem); }
.catalog-layout:has([data-catalog-state='category']) { padding-block:clamp(.25rem,1.5vw,1.25rem) clamp(1rem,3.25vw,2.75rem); }
.catalog-commercial { min-width:0; }
.catalog-sidebar { display:none; }
.catalog-toolbar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.45rem .75rem; min-height:48px; margin-bottom:.8rem; scroll-margin-top:var(--catalog-sticky-top); }
.catalog-toolbar p { font:800 clamp(.83rem,1.22vw,1.02rem)/1.2 var(--street-font-body); }
.catalog-toolbar-actions { display:flex; flex-wrap:wrap; align-items:center; gap:.4rem; }
.catalog-toolbar-actions:only-child { margin-inline-start:auto; }
.catalog-filter-trigger { display:inline-flex; align-items:center; justify-content:center; gap:.38rem; min-height:44px; padding-inline:.6rem; border-radius:.6rem; background:var(--street-black); color:var(--street-cream); font:750 .78rem/1.2 var(--street-font-body); }
.catalog-filter-trigger:hover { background:#2a2a2e; }
.catalog-filter-trigger span,.catalog-filter-header h2 span,.catalog-draft-count { display:inline-grid; place-items:center; min-width:1.25rem; min-height:1.25rem; padding-inline:.2rem; border-radius:1rem; background:var(--street-accent); color:var(--street-black); font:800 .7rem/1 var(--street-font-body); }
.catalog-chips { display:flex; gap:.38rem; align-items:center; max-width:100%; overflow-x:auto; scrollbar-width:thin; }
.catalog-chips:not(:empty) { margin-bottom:.75rem; padding-block:.12rem; }
.catalog-chips button { flex:none; display:flex; align-items:center; gap:.4rem; min-height:44px; padding-inline:.6rem; border-radius:.5rem; background:var(--street-accent-soft); color:var(--street-accent-ink); font:750 .75rem/1.2 var(--street-font-body); }
.catalog-chips button:hover { background:#ffdac1; }
.catalog-chips .catalog-reset { background:transparent; text-decoration:underline; text-underline-offset:.2em; }
.catalog-products { position:relative; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(1rem,2.35vw,2rem) clamp(.55rem,1.6vw,1.35rem); }
.catalog-discovery ul { display:flex; justify-content:center; flex-wrap:wrap; gap:.4rem; margin-top:.9rem; }
.catalog-discovery a { display:flex; align-items:center; min-height:44px; padding:.35rem .7rem; color:var(--street-text); background:var(--street-surface-subtle); border-radius:var(--street-radius); font-size:var(--street-type-small); }
.catalog-discovery a:hover { background:var(--street-accent-soft); }
.catalog-pagination { display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:.3rem; margin-top:1.7rem; }
.catalog-pagination > :is(a,button,span) { display:grid; place-items:center; min-width:44px; min-height:44px; border-radius:.6rem; background:var(--street-surface-subtle); font-weight:750; }
.catalog-pagination [aria-current=page] { background:var(--street-accent); color:var(--street-black); }
.catalog-pagination a:hover:not([aria-current=page]) { background:var(--street-accent-soft); }
.catalog-pagination button:disabled { opacity:.42; }
.catalog-pagination > span { background:transparent; }
:global(html:has(.catalog-dialog[open])) { overflow:hidden; }
.catalog-dialog { top:var(--catalog-sheet-top,0px); bottom:auto; height:var(--catalog-sheet-height,100dvh); }
.catalog-dialog[open] { grid-template-rows:minmax(0,1fr); }
.catalog-dialog:deep(.overlay-panel) { grid-template-rows:auto minmax(0,1fr) auto; gap:.45rem; max-height:min(92%,45rem); padding:0; border:1px solid var(--street-border); border-bottom:0; background:var(--street-page); color:var(--street-text); }
.catalog-dialog:deep(.overlay-heading) { min-height:54px; padding-inline:1rem; }
.catalog-dialog:deep(.overlay-heading h2) { display:flex; align-items:center; gap:.55rem; }
.catalog-dialog:deep(.overlay-content) { min-width:0; padding:0 max(1rem,env(safe-area-inset-right)) .55rem max(1rem,env(safe-area-inset-left)); overflow-x:hidden; scrollbar-width:thin; scrollbar-color:#655e61 transparent; }
.catalog-dialog:deep(.overlay-actions) { flex-wrap:nowrap; padding:.6rem max(1rem,env(safe-area-inset-right)) calc(.6rem + env(safe-area-inset-bottom)) max(1rem,env(safe-area-inset-left)); border-top:1px solid var(--street-border); }
.catalog-dialog:deep(.overlay-actions button:last-child) { flex:1; color:var(--street-black); }
@media(max-width:380px) { .catalog-dialog:deep(.overlay-actions button) { padding-inline:.6rem; } }
@media(min-width:740px) { .catalog-products { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(min-width:1200px) {
  .catalog-has-filters { display:grid; grid-template-columns:clamp(17rem,23vw,21rem) minmax(0,1fr); gap:clamp(1.5rem,2.25vw,2.5rem); }
  .catalog-sidebar { display:block; position:sticky; top:var(--catalog-sidebar-top,var(--catalog-sticky-top)); align-self:start; min-width:0; padding:.85rem 1rem; border-radius:.8rem; background:var(--street-page); color:var(--street-text); }
  .catalog-filter-header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.15rem .45rem; min-height:44px; margin-bottom:.28rem; }
  .catalog-filter-header h2 { display:flex; align-items:center; gap:.45rem; font:600 1.28rem/1.15 var(--street-font-display); }
  .catalog-filter-header h2 .iconify { color:var(--street-accent); }
  .catalog-filter-header button { min-height:44px; color:var(--street-accent-ink); font-size:.68rem; text-decoration:underline; text-underline-offset:.18em; }
  .catalog-filter-trigger { display:none; }
  .catalog-chips { flex-wrap:wrap; overflow:visible; }
}
@media(max-width:360px) {
  .catalog-toolbar { display:grid; grid-template-columns:minmax(0,1fr); }
  .catalog-toolbar-actions { justify-content:space-between; }
}
</style>
