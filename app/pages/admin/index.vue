<script setup lang="ts">
import type { gsap } from 'gsap'
import type { WorkspaceDashboard, WorkspaceProduct } from '~~/shared/admin-workspace'
import { formattedStorePhone } from '~~/shared/store-settings'
import type { AdminSession } from '~~/shared/admin-validation'

definePageMeta({ layout: 'workspace', middleware: 'admin' })

const { t } = useI18n()
const account = useState<AdminSession['account']>('workspace-account')
const event = useRequestEvent()
const { data, error, pending, refresh } = await useAsyncData('workspace-dashboard', async (_, { signal }) => {
  if (import.meta.server && event?.context.readWorkspaceDashboard) {
    return (event.context.readWorkspaceDashboard as () => Promise<WorkspaceDashboard>)()
  }
  return $fetch<WorkspaceDashboard>('/api/admin/dashboard', { signal })
}, { lazy: true })

const firstName = computed(() => account.value?.name.trim().split(/\s+/, 1)[0])
const title = computed(() => firstName.value ? t('workspace.greeting', { name: firstName.value }) : t('workspace.welcome'))
const date = new Intl.DateTimeFormat('fr-BJ', { dateStyle: 'full', timeZone: 'Africa/Porto-Novo' }).format(new Date())
const format = new Intl.NumberFormat('fr-BJ')
const formatCount = (count?: number | null) => count == null ? '—' : format.format(count)
const loading = computed(() => pending.value && !data.value)
const states = ['online', 'draft', 'hidden', 'archived'] as const
const total = computed(() => data.value?.counts.total ?? 0)
const quickActions = [
  { key: 'drafts', icon: 'solar:document-add-bold-duotone', query: { tab: 'draft' } },
  { key: 'archives', icon: 'solar:archive-bold-duotone', query: { tab: 'archived' } },
  { key: 'unavailable', icon: 'solar:box-minimalistic-bold-duotone', query: { availability: 'unavailable' } },
] as const

const indicators = computed(() => [
  { key: 'categories', value: data.value?.categories, icon: 'solar:folder-2-bold-duotone' },
  { key: 'promotions', value: data.value?.onlinePromotions, icon: 'solar:tag-bold-duotone' },
])

const configuration = computed(() => data.value?.configuration)
const setup = computed(() => {
  const config = configuration.value
  const unknown = { label: t(data.value?.configurationState === 'uninitialized' ? 'storeSettings.notInitializedShort' : 'overview.configuration.unknown'), state: 'neutral' }
  const optional = { label: t('overview.configuration.optional'), state: 'neutral' }
  const method = (option: NonNullable<WorkspaceDashboard['configuration']>['delivery'] | undefined) => {
    if (!option) return unknown
    if (!option.enabled) return { label: t('overview.configuration.disabled'), state: 'neutral' }
    return option.hasInformation ? { label: t('overview.configuration.documented'), state: 'positive' }
      : { label: t('overview.configuration.infoMissing'), state: 'attention' }
  }
  return [
    {
      key: 'whatsapp', icon: 'shop-brand:whatsapp',
      detail: config ? config.whatsapp
        ? { label: formattedStorePhone(config.whatsapp), state: 'positive' }
        : { label: t('overview.configuration.missing'), state: config.ordering ? 'attention' : 'neutral' } : unknown,
    },
    { key: 'social', icon: 'solar:share-linear', detail: config ? config.social
      ? { label: t('workspace.socialCount', config.social), state: 'positive' } : optional : unknown },
    { key: 'delivery', icon: 'solar:delivery-linear', detail: method(config?.delivery) },
    { key: 'pickup', icon: 'solar:shop-linear', detail: method(config?.pickup) },
  ]
})

const selected = shallowRef<WorkspaceProduct | null>(null)
const menuOpen = ref(false)
const menuAnchor = shallowRef<HTMLElement | null>(null)
const menuId = useId()
const desktop = ref(false)
let viewport: MediaQueryList | undefined
const root = useTemplateRef<HTMLElement>('root')
const { $gsap } = useNuxtApp()
let motion: gsap.Context | undefined

function updateViewport() {
  desktop.value = viewport?.matches ?? false
  menuOpen.value = false
}

function showMenu(product: WorkspaceProduct, event: MouseEvent) {
  if (menuOpen.value && selected.value?.id === product.id) {
    menuOpen.value = false
    return
  }
  selected.value = product
  menuAnchor.value = event.currentTarget as HTMLElement
  menuOpen.value = true
}

onMounted(() => {
  viewport = window.matchMedia('(min-width:901px)')
  updateViewport()
  viewport.addEventListener('change', updateViewport)
  if (!$gsap || !root.value || matchMedia('(prefers-reduced-motion:reduce)').matches) return
  motion = $gsap.context(() => {
    $gsap.from('[data-overview-module]', {
      y: 7, opacity: .8, duration: .26, stagger: .04, ease: 'power2.out', clearProps: 'transform,opacity',
    })
  }, root.value)
})

watch(data, (value, previous) => {
  if (!value || previous || !motion || matchMedia('(prefers-reduced-motion:reduce)').matches) return
  motion.add(() => {
    $gsap.from('[data-overview-loaded]', { opacity: .65, duration: .2, ease: 'power2.out', clearProps: 'opacity' })
  })
}, { flush: 'post', once: true })

onUnmounted(() => {
  viewport?.removeEventListener('change', updateViewport)
  motion?.revert()
})

useSeoMeta({ title: () => t('workspace.home'), robots: 'noindex, nofollow' })
watch(error, failure => {
  if (failure?.statusCode === 401 || failure?.statusCode === 403) void navigateTo('/admin/connexion', { replace: true })
})
</script>

<template>
  <div ref="root" class="workspace-overview-bento">
    <header class="overview-panel overview-welcome" data-overview-module>
      <div class="overview-welcome-copy">
        <p class="overview-date">{{ date }}</p>
        <h1>{{ title }}</h1>
        <p>{{ t('overview.intro') }}</p>
      </div>
      <NuxtLink class="overview-cta" to="/admin/produits/nouveau">
        <Icon name="solar:add-circle-linear" mode="svg" aria-hidden="true" />
        {{ t('workspace.addProduct') }}
      </NuxtLink>
    </header>

    <div v-if="error" role="alert" class="overview-panel overview-alert">
      <Icon name="solar:danger-circle-bold-duotone" mode="svg" aria-hidden="true" />
      <p>{{ t('workspace.dataError') }}</p>
      <button type="button" class="overview-small-button" :disabled="pending" @click="refresh()">{{ t('admin.retry') }}</button>
    </div>

    <section class="overview-panel overview-catalog" aria-labelledby="overview-catalog-title" :aria-busy="loading" data-overview-module>
      <h2 id="overview-catalog-title">{{ t('overview.catalog') }}</h2>
      <div class="overview-total" data-overview-loaded>
        <strong :class="{ 'overview-number-loading': loading }">{{ formatCount(data?.counts.total) }}</strong>
        <span>{{ t('workspace.total') }}</span>
      </div>
      <div class="overview-distribution" aria-hidden="true" :class="{ 'overview-skeleton': loading }">
        <template v-if="data && total > 0">
          <span v-for="state in states.filter(key => data!.counts[key] > 0)" :key="state" :data-state="state"
            :style="{ flexGrow: data.counts[state] }" />
        </template>
      </div>
      <dl class="overview-legend" data-overview-loaded>
        <div v-for="state in states" :key="state">
          <dt><i :data-state="state" aria-hidden="true" />{{ t('overview.states.' + state) }}</dt>
          <dd>{{ formatCount(data?.counts[state]) }}</dd>
        </div>
      </dl>
    </section>

    <section class="overview-panel overview-indicators" aria-labelledby="overview-indicators-title" :aria-busy="loading" data-overview-module>
      <h2 id="overview-indicators-title">{{ t('overview.indicators') }}</h2>
      <dl class="overview-indicator-list" data-overview-loaded>
        <div v-for="indicator in indicators" :key="indicator.key" :data-kind="indicator.key">
          <dt>
            <span class="overview-indicator-icon" aria-hidden="true"><Icon :name="indicator.icon" mode="svg" /></span>
            {{ t('overview.indicator.' + indicator.key) }}
          </dt>
          <dd>{{ formatCount(indicator.value) }}</dd>
        </div>
      </dl>
    </section>

    <section class="overview-panel overview-recent" aria-labelledby="overview-recent-title" :aria-busy="loading" data-overview-module>
      <header class="overview-module-heading">
        <h2 id="overview-recent-title">{{ t('workspace.recent') }}</h2>
        <NuxtLink to="/admin/produits" class="overview-small-button">{{ t('overview.inventory') }}</NuxtLink>
      </header>

      <div v-if="loading" aria-hidden="true" class="overview-recent-loading">
        <div v-for="row in 3" :key="row"><i class="overview-skeleton" /><i class="overview-skeleton" /></div>
      </div>
      <template v-else-if="data?.recent.length">
        <div class="overview-recent-labels" aria-hidden="true">
          <span>{{ t('overview.product') }}</span><span>{{ t('overview.price') }}</span>
          <span>{{ t('overview.publication') }}</span><span>{{ t('overview.availability') }}</span>
        </div>
        <ul class="overview-recent-list" data-overview-loaded>
          <li v-for="product in data.recent" :key="product.id" class="overview-product">
            <span class="overview-product-image">
              <img v-if="product.image" :src="product.image" alt="" width="48" height="48" loading="lazy">
              <Icon v-else name="solar:gallery-linear" mode="svg" aria-hidden="true" />
            </span>
            <div class="overview-product-identity"><strong>{{ product.name }}</strong><small>{{ product.category }}</small></div>
            <strong class="overview-product-price">
              {{ t('currency', { amount: format.format(product.price) }) }}
              <small v-if="product.promotion">{{ t('workspace.promotionShort') }}</small>
            </strong>
            <div class="overview-product-status">
              <span class="overview-publication" :data-state="product.state">{{ t('workspace.states.' + product.state) }}</span>
              <span class="overview-availability" :data-stock="product.availability">{{ t('overview.stock.' + product.availability) }}</span>
            </div>
            <button type="button" class="overview-product-menu-button" :aria-label="t('inventory.productActions', { name: product.name })"
              :aria-controls="menuId" :aria-expanded="menuOpen && selected?.id === product.id" @click="showMenu(product, $event)">
              <Icon name="solar:menu-dots-linear" mode="svg" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </template>
      <div v-else class="overview-empty" data-overview-loaded>
        <span class="overview-empty-icon"><Icon name="solar:box-minimalistic-bold-duotone" mode="svg" aria-hidden="true" /></span>
        <div>
          <strong>{{ t(error ? 'workspace.recentUnavailable' : 'overview.emptyTitle') }}</strong>
          <p v-if="!error">{{ t('overview.emptyBody') }}</p>
        </div>
      </div>
    </section>

    <section class="overview-panel overview-quick" aria-labelledby="overview-quick-title" data-overview-module>
      <h2 id="overview-quick-title">{{ t('workspace.quick') }}</h2>
      <div class="overview-quick-list">
        <NuxtLink v-for="action in quickActions" :key="action.key" :data-action="action.key" :to="{ path: '/admin/produits', query: action.query }">
          <span class="overview-quick-icon"><Icon :name="action.icon" mode="svg" aria-hidden="true" /></span>
          {{ t('overview.quick.' + action.key) }}
        </NuxtLink>
      </div>
    </section>

    <section class="overview-panel overview-configuration" aria-labelledby="overview-configuration-title" :aria-busy="loading" data-overview-module>
      <header class="overview-module-heading">
        <h2 id="overview-configuration-title"><NuxtLink to="/admin/parametres">{{ t('overview.configuration.title') }}</NuxtLink></h2>
        <span v-if="configuration" class="overview-ordering" :data-enabled="configuration.ordering">
          {{ t(configuration.ordering ? 'overview.configuration.orderingOn' : 'overview.configuration.orderingOff') }}
        </span>
      </header>
      <dl class="overview-configuration-list" data-overview-loaded>
        <div v-for="row in setup" :key="row.key">
          <dt><Icon :name="row.icon" mode="svg" aria-hidden="true" />{{ t('overview.configuration.' + row.key) }}</dt>
          <dd :data-state="row.detail.state">{{ loading ? '—' : row.detail.label }}</dd>
        </div>
      </dl>
    </section>

    <AdminWorkspaceLayer v-model="menuOpen" v-model:anchor="menuAnchor" :label="menuId"
      :desktop="desktop" :above="false" appearance="shell" variant="options" class="workspace-shell-layer overview-context-menu"
      :title="selected?.name ?? t('overview.product')">
      <nav v-if="selected" :aria-label="t('inventory.productActions', { name: selected.name })">
        <p v-if="desktop" class="overview-context-name">{{ selected.name }}</p>
        <NuxtLink class="workspace-layer-item" :to="'/admin/produits/' + selected.id" @click="menuOpen = false">
          <Icon name="solar:eye-linear" mode="svg" aria-hidden="true" />{{ t('overview.viewProduct') }}
        </NuxtLink>
        <NuxtLink v-if="selected.state !== 'archived'" class="workspace-layer-item"
          :to="'/admin/produits/' + selected.id + '/modifier'" @click="menuOpen = false">
          <Icon name="solar:pen-linear" mode="svg" aria-hidden="true" />{{ t('inventory.edit') }}
        </NuxtLink>
      </nav>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-overview.css"></style>
