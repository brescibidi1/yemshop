<script setup lang="ts">
import { pieces } from '~/data/lookbook'
import { homeCampaigns } from '~/data/home-campaigns'
import { shopCategories, storefront } from '~/data/storefront'

definePageMeta({ validate: route => !route.params.categorie || shopCategories.some(item => item.path === `${storefront.collections}/${route.params.categorie}`) })
const { t } = useI18n()
const route = useRoute()
const { origin } = useRequestURL()
const category = computed(() => shopCategories.find(item => item.path === route.path.replace(/\/$/, '')))
const title = computed(() => t(category.value?.label ?? 'collections.title'))
const description = computed(() => t(category.value ? `navigation.collectionDescriptions.${category.value.id}` : 'collections.description'))
useSeoMeta({ title: () => t('collections.seoTitle', { category: title.value }), description, ogDescription: description, robots: import.meta.dev ? 'noindex, nofollow' : undefined })
useHead(() => ({ link: [{ rel: 'canonical', href: origin + (category.value?.path ?? storefront.collections) }] }))

const source = computed(() => category.value ? pieces.filter(piece => piece.category === category.value?.id) : pieces)
const limit = 12
const drawer = ref(false)
const draft = ref<Record<string, string>>({})
const unique = (values: string[]) => [...new Set(values)]
const option = (value: string, label = value) => ({ value, label })
const filters = computed(() => {
  const sizes = unique(source.value.flatMap(piece => piece.sizes))
  const colors = unique(source.value.flatMap(piece => piece.colors ?? []))
  const states = unique(source.value.flatMap(piece => piece.availability ? [piece.availability] : []))
  const prices = [option('under', t('shop.priceOptions.under')), option('over', t('shop.priceOptions.over'))]
  return [
    { key: 'prix', label: t('shop.priceFilter'), options: prices },
    { key: 'pointure', label: t('product.shoeSize'), options: sizes.filter(size => /^\d/.test(size)).map(size => option(size)) },
    { key: 'taille', label: t('product.size'), options: sizes.filter(size => !/^\d/.test(size)).map(size => option(size)) },
    { key: 'couleur', label: t('commerce.color'), options: colors.map(color => option(color)) },
    { key: 'disponibilite', label: t('commerce.availability'), options: states.map(state => option(state, t('commerce.' + state))) },
  ].filter(filter => filter.options.length && source.value.length).map(filter => ({
    ...filter, options: [option('', t('commerce.allOptions')), ...filter.options],
  }))
})
const sortOptions = computed(() => [
  ...['default', 'asc', 'desc'].map(value => option(value, t('shop.sortOptions.' + value))),
  ...(source.value.length && source.value.every(piece => piece.addedAt && Number.isFinite(Date.parse(piece.addedAt))) ? [option('recent', t('commerce.recent'))] : []),
])
const sort = computed(() => sortOptions.value.some(item => item.value === route.query.tri) ? String(route.query.tri) : 'default')
const selected = computed(() => Object.fromEntries(filters.value.map(filter => [
  filter.key, filter.options.find(item => item.value === route.query[filter.key])?.value ?? '',
])))
const chips = computed(() => filters.value.flatMap(filter => selected.value[filter.key]
  ? [{ key: filter.key, label: filter.options.find(item => item.value === selected.value[filter.key])!.label }]
  : []))
const results = computed(() => {
  const { prix, taille, pointure, couleur, disponibilite } = selected.value
  const matches = source.value.filter(piece =>
    (!taille || piece.sizes.includes(taille)) &&
    (!pointure || piece.sizes.includes(pointure)) &&
    (!couleur || piece.colors?.includes(couleur)) &&
    (!disponibilite || piece.availability === disponibilite) &&
    (!prix || (prix === 'under' ? piece.price < 15000 : piece.price >= 15000)))
  if (sort.value === 'recent') return matches.sort((a, b) => Date.parse(b.addedAt!) - Date.parse(a.addedAt!))
  if (sort.value === 'default') return matches
  return matches.sort((a, b) => sort.value === 'asc' ? a.price - b.price : b.price - a.price)
})
const pages = computed(() => Math.ceil(results.value.length / limit))
const page = computed(() => Math.max(1, Math.min(pages.value, Number(String(route.query.page).match(/^\d+$/)?.[0]) || 1)))
const visible = computed(() => results.value.slice((page.value - 1) * limit, page.value * limit))

function change(values: Record<string, string>) {
  return navigateTo({ path: route.path, query: { ...route.query, page: undefined, ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value === 'default' ? undefined : value || undefined])) } })
}
function openFilters() {
  draft.value = { ...selected.value }
  drawer.value = true
}
async function applyFilters() {
  await change(Object.fromEntries(filters.value.map(filter => [filter.key, draft.value[filter.key] ?? ''])))
  drawer.value = false
}
</script>

<template>
  <main class="street-container catalog-page">
    <nav class="catalog-crumb" :aria-label="t('shop.breadcrumb')">
      <NuxtLink to="/">{{ t('commerce.home') }}</NuxtLink>
      <Icon name="ph:caret-right" aria-hidden="true" />
      <NuxtLink v-if="category" :to="storefront.collections">{{ t('footer.collections') }}</NuxtLink>
      <Icon v-if="category" name="ph:caret-right" aria-hidden="true" />
      <span aria-current="page">{{ title }}</span>
    </nav>

    <header id="categories" class="catalog-intro" :class="{ 'catalog-category-intro': category }">
      <div>
        <span class="catalog-kicker"><span aria-hidden="true" />{{ t('brand') }}</span>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
      <img v-if="category" :src="homeCampaigns[category.id]" alt="" width="160" height="130">
    </header>

    <div class="catalog-layout" :class="{ 'catalog-has-filters': filters.length }">
      <aside v-if="filters.length" class="catalog-sidebar" :aria-label="t('shop.filters')">
        <h2><Icon name="ph:sliders-horizontal" aria-hidden="true" />{{ t('shop.filters') }}</h2>
        <CatalogFilterGroups :filters="filters" :values="selected" @change="(key, value) => change({ [key]: value })" />
        <StreetTextLink v-if="chips.length || sort !== 'default'" :to="route.path">{{ t('shop.reset') }}</StreetTextLink>
      </aside>

      <div>
        <div class="catalog-toolbar">
          <p role="status">{{ t('collections.count', results.length) }}</p>
          <StreetButton v-if="filters.length" class="catalog-filter-trigger" variant="outline" icon="ph:sliders-horizontal" aria-haspopup="dialog" @click="openFilters">{{ t('shop.filters') }}<span v-if="chips.length"> ({{ chips.length }})</span></StreetButton>
          <StreetSelect v-if="source.length" class="catalog-sort" :label="t('shop.sort')" :options="sortOptions" :model-value="sort" @update:model-value="change({ tri: $event ?? '' })" />
        </div>
        <div v-if="chips.length" class="catalog-chips">
          <button v-for="chip in chips" :key="chip.key" type="button" :aria-label="t('commerce.removeFilter', { label: chip.label })" @click="change({ [chip.key]: '' })">{{ chip.label }} <Icon name="ph:x-bold" aria-hidden="true" /></button>
          <StreetTextLink :to="route.path">{{ t('shop.reset') }}</StreetTextLink>
        </div>
        <div v-if="visible.length" class="catalog-products">
          <CatalogCard v-for="piece in visible" :key="piece.id" :piece="piece" />
        </div>
        <StreetEmptyState v-else class="catalog-empty" icon="ph:magnifying-glass" :title="t('collections.empty')" :description="source.length ? t('shop.emptyFilters') : undefined">
          <StreetTextLink v-if="source.length || category" :to="source.length ? route.path : storefront.collections">{{ t(source.length ? 'shop.reset' : 'navigation.allPieces') }}</StreetTextLink>
        </StreetEmptyState>
        <nav v-if="pages > 1" class="catalog-pagination" :aria-label="t('commerce.pagination')">
          <NuxtLink v-for="number in pages" :key="number" :to="{ path: route.path, query: { ...route.query, page: number > 1 ? number : undefined } }" :aria-current="number === page ? 'page' : undefined">{{ number }}</NuxtLink>
        </nav>
      </div>
    </div>
    <StreetDialog v-model="drawer" placement="bottom" :title="t('shop.filters')" class="catalog-dialog">
      <div class="catalog-draft">
        <CatalogFilterGroups :filters="filters" :values="draft" @change="(key, value) => draft[key] = value" />
      </div>
      <template #actions>
        <StreetButton variant="ghost" @click="draft = {}">{{ t('shop.reset') }}</StreetButton>
        <StreetButton @click="applyFilters">{{ t('commerce.applyFilters') }}</StreetButton>
      </template>
    </StreetDialog>
  </main>
</template>

<style scoped>
:global(.shop-shell:has(.catalog-page)) { background:white; }
.catalog-page { padding-block:1.25rem clamp(3rem,7vw,6rem); }
.catalog-crumb { display:flex; flex-wrap:wrap; align-items:center; gap:.5rem; font-size:.84rem; color:var(--street-text-muted); margin-bottom:1rem; }
.catalog-crumb a:hover { text-decoration:underline; }
.catalog-intro { display:grid; align-items:center; padding:clamp(.6rem,2.4vw,2rem) 0 clamp(1rem,2.7vw,2rem); margin-bottom:clamp(1rem,2.4vw,2rem); border-bottom:1px solid #d9d0c8; scroll-margin-top:11rem; }
.catalog-category-intro { grid-template-columns:minmax(0,1fr) minmax(80px,33%); gap:clamp(.7rem,3vw,2.4rem); }
.catalog-intro h1 { font:600 clamp(2.1rem,5vw,4.35rem)/1.12 var(--street-font-display); letter-spacing:normal; margin:.35rem 0 .55rem; }
.catalog-intro p { max-width:60ch; font-size:clamp(.9rem,1.4vw,1.1rem); color:var(--street-text-muted); }
.catalog-intro img { justify-self:end; width:min(100%,19rem); height:clamp(5.25rem,13vw,11rem); object-fit:contain; background:linear-gradient(145deg,#fff 3%,#f5ece3 96%); border-radius:52% 52% 14px 14px; }
.catalog-kicker { display:flex; align-items:center; gap:.55rem; font-size:.76rem; font-weight:770; letter-spacing:.06em; }
.catalog-kicker span { width:1.45rem; height:3px; background:var(--street-accent); transform:skewX(-22deg); }
.catalog-toolbar { display:flex; align-items:end; flex-wrap:wrap; justify-content:space-between; gap:.75rem; margin-bottom:1rem; }
.catalog-toolbar p { font:650 1rem/1.35 var(--street-font-body); align-self:center; }
.catalog-sort { min-width:min(100%,12rem); }
.catalog-chips { display:flex; flex-wrap:wrap; gap:.5rem; align-items:center; margin-bottom:1rem; }
.catalog-chips button { display:flex; align-items:center; gap:.4rem; min-height:44px; padding:.35rem .65rem; border-radius:8px; background:#fff0e7; color:var(--street-accent-ink); }
.catalog-products { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(1.05rem,3vw,2.5rem) clamp(.6rem,1.65vw,1.35rem); }
.catalog-sidebar { display:none; }
.catalog-empty { padding-block:2.5rem; }
.catalog-pagination { display:flex; justify-content:center; gap:.5rem; margin-top:1.5rem; }
.catalog-pagination a { display:grid; place-items:center; min-width:44px; min-height:44px; border:1px solid #ececec; border-radius:8px; }
.catalog-pagination [aria-current] { background:#181818; color:white; }
.catalog-draft { display:grid; gap:1rem; }
:global(html:has(.catalog-dialog[open])) { overflow:hidden; }
@media(min-width:730px) { .catalog-products { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@media(min-width:1050px) {
  .catalog-has-filters { display:grid; grid-template-columns:minmax(185px,.72fr) minmax(0,3.28fr); gap:clamp(1.35rem,3.4vw,3rem); }
  .catalog-sidebar { display:grid; gap:.75rem; align-self:start; padding-inline-end:.5rem; }
  .catalog-sidebar h2 { display:flex; gap:.5rem; align-items:center; font:600 1.2rem/1.14 var(--street-font-display); }
  .catalog-toolbar .catalog-filter-trigger { display:none; }
}
@media(min-width:1320px) { .catalog-products { grid-template-columns:repeat(4,minmax(0,1fr)); } }
@media(max-width:520px) {
  .catalog-toolbar { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:.55rem; }
  .catalog-toolbar .catalog-sort { grid-column:1/-1; }
  .catalog-category-intro h1 { font-size:clamp(1.8rem,8vw,2.35rem); }
}
</style>
