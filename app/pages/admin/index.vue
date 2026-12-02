<script setup lang="ts">
import type { WorkspaceDashboard } from '~~/shared/admin-workspace'
import type { AdminSession } from '~~/shared/admin-validation'

definePageMeta({layout:'workspace',middleware:'admin'})
const { t } = useI18n()
const account = useState<AdminSession['account']>('workspace-account')
const event = useRequestEvent()
const { data, error, pending, refresh } = await useAsyncData('workspace-dashboard', async () => {
  if (import.meta.server && event?.context.readWorkspaceDashboard) {
    return (event.context.readWorkspaceDashboard as () => Promise<WorkspaceDashboard>)()
  }
  return $fetch<WorkspaceDashboard>('/api/admin/dashboard')
}, {lazy:true})
const firstName = computed(() => account.value?.name.trim().split(/\s+/,1)[0])
const title = computed(() => firstName.value ? t('workspace.greeting',{name:firstName.value}) : t('workspace.welcome'))
const date = new Intl.DateTimeFormat('fr-BJ',{dateStyle:'full',timeZone:'Africa/Porto-Novo'}).format(new Date())
const number = new Intl.NumberFormat('fr-BJ')
const metrics = [
  {key:'online',tone:'green'},
  {key:'hidden',tone:'neutral'},
  {key:'promotion',tone:'orange'},
] as const
const actions = [
  {key:'add',label:'addProduct',icon:'ph:plus-bold',to:'/admin/produits/nouveau'},
  {key:'categories',label:'manageCategories',icon:'ph:tag-bold',to:'/admin/categories'},
  {key:'promotions',label:'managePromotions',icon:'ph:percent-bold',to:'/admin/promotions'},
  {key:'settings',label:'settings',icon:'ph:gear-six-bold',to:'/admin/parametres'},
] as const
const readiness = computed(() => {
  const state = data.value?.readiness
  const whatsapp = state?.whatsapp?.replace(/^(\+229)(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5 $6')
  return [
    {key:'whatsapp',icon:'fa6-brands:whatsapp',value:whatsapp || t(state ? 'workspace.missing' : 'workspace.unverified'),ready:!!whatsapp},
    {key:'social',icon:'ph:instagram-logo',value:state?.social ? t('workspace.socialCount',state.social) : t(state?.social === 0 ? 'workspace.missing' : 'workspace.unverified'),ready:!!state?.social},
    {key:'publicCatalog',icon:'ph:storefront',value:t(!state ? 'workspace.unverified' : state.catalog ? 'workspace.catalogEligible' : 'workspace.catalogEmpty'),ready:false},
  ]
})
useSeoMeta({title:()=>t('workspace.home'),robots:'noindex, nofollow'})
watch(error, failure => {
  if (failure?.statusCode === 401 || failure?.statusCode === 403) void navigateTo('/admin/connexion',{replace:true})
})
</script>

<template>
  <div class="workspace-dashboard">
    <header class="workspace-intro" data-workspace-enter>
      <div><p class="workspace-date">{{ date }}</p><h1>{{ title }}</h1><p class="workspace-intro-copy">{{ t('workspace.intro') }}</p></div>
      <AdminWorkspaceAction to="/admin/produits/nouveau" :label="t('workspace.addProduct')" :compact-label="t('workspace.add')" />
    </header>

    <div v-if="error" class="workspace-alert" role="alert">
      <span>{{ t('workspace.dataError') }}</span>
      <button class="workspace-button" type="button" @click="refresh()">{{ t('admin.retry') }}</button>
    </div>

    <section class="workspace-overview" :aria-label="t('workspace.groups.catalog')" :aria-busy="pending" data-workspace-enter>
      <NuxtLink to="/admin/produits" class="workspace-catalog">
        <span class="workspace-catalog-label">{{ t('workspace.groups.catalog') }}</span>
        <div class="workspace-catalog-total">
          <strong :class="{'workspace-placeholder':pending}">{{ data ? number.format(data.counts.total) : '—' }}</strong>
          <span>{{ t('workspace.total') }}</span>
        </div>
        <Icon name="ph:arrow-up-right" aria-hidden="true" />
      </NuxtLink>
      <div class="workspace-metrics">
        <div v-for="metric in metrics" :key="metric.key" class="workspace-metric" :data-tone="metric.tone">
          <span class="workspace-metric-dot" aria-hidden="true" />
          <strong :class="{'workspace-placeholder':pending}">{{ data ? number.format(data.counts[metric.key]) : '—' }}</strong>
          <span class="workspace-metric-caption">{{ t('workspace.'+metric.key) }}</span>
        </div>
      </div>
    </section>

    <div class="workspace-columns" data-workspace-enter>
      <section>
        <AdminWorkspaceHeading :title="t('workspace.quick')" />
        <div class="workspace-quick">
          <NuxtLink v-for="action in actions" :key="action.key" :to="action.to" :aria-label="t('workspace.'+action.label)">
            <span class="workspace-quick-icon"><Icon :name="action.icon" aria-hidden="true" /></span>
            <span class="workspace-quick-copy"><strong>{{ t('workspace.'+action.label) }}</strong><small>{{ t('workspace.actions.'+action.key) }}</small></span>
            <strong class="workspace-quick-short" aria-hidden="true">{{ t('workspace.short.'+action.key) }}</strong>
            <Icon class="workspace-quick-arrow" name="ph:arrow-up-right" aria-hidden="true" />
          </NuxtLink>
        </div>
      </section>

      <section :aria-busy="pending">
        <AdminWorkspaceHeading :title="t('workspace.recent')">
          <NuxtLink to="/admin/produits" class="workspace-inline"><span>{{ t('workspace.viewCatalog') }}</span><Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></NuxtLink>
        </AdminWorkspaceHeading>
        <ul v-if="pending && !data" class="workspace-inventory" aria-hidden="true">
          <li v-for="row in 4" :key="row"><span class="workspace-thumbnail workspace-placeholder" /><span class="workspace-placeholder workspace-skeleton-text" /></li>
        </ul>
        <ul v-else-if="data?.recent.length" class="workspace-inventory">
          <li v-for="product in data.recent" :key="product.id">
            <span class="workspace-thumbnail">
              <img v-if="product.image" :src="product.image" alt="" loading="lazy" width="70" height="48">
              <Icon v-else name="ph:image" aria-hidden="true" />
            </span>
            <span class="workspace-product"><strong>{{ product.name }}</strong><small>{{ product.category }}</small></span>
            <strong class="workspace-price">{{ t('currency',{amount:number.format(product.price)}) }}</strong>
            <span class="workspace-badges">
              <span class="workspace-badge" :data-status="product.state">{{ t('workspace.states.'+product.state) }}</span>
              <span v-if="product.promotion" class="workspace-badge" data-status="promotion">{{ t('workspace.promotionShort') }}</span>
            </span>
            <NuxtLink :to="'/admin/produits/'+product.id" class="workspace-icon-button" :aria-label="t('workspace.productDestination',{name:product.name})">
              <Icon name="ph:arrow-up-right" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
        <div v-else class="workspace-empty">
          <Icon name="ph:package" aria-hidden="true" />
          <strong>{{ t(error ? 'workspace.recentUnavailable' : 'workspace.empty') }}</strong>
          <p v-if="!error">{{ t('workspace.emptyCopy') }}</p>
        </div>
      </section>
    </div>

    <section class="workspace-readiness" data-workspace-enter>
      <div><AdminWorkspaceHeading :title="t('workspace.readiness')" /><p>{{ t('workspace.readinessCopy') }}</p></div>
      <dl>
        <div v-for="item in readiness" :key="item.key">
          <dt><Icon :name="item.icon" aria-hidden="true" />{{ t('workspace.'+item.key) }}</dt>
          <dd>{{ item.value }}<Icon :name="item.ready ? 'ph:check-circle-fill' : 'ph:minus-circle'" :class="{'is-ready':item.ready}" aria-hidden="true" /></dd>
        </div>
      </dl>
      <NuxtLink to="/" class="workspace-button">{{ t('workspace.viewStore') }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></NuxtLink>
    </section>
  </div>
</template>
