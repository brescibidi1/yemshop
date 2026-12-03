<script setup lang="ts">
import type { gsap } from 'gsap'
import type { AdminSession } from '~~/shared/admin-validation'

const { t } = useI18n()
const route = useRoute()
const studioTitle = computed(() => route.path === '/admin/produits/nouveau' ? t('studio.newTitle')
  : /^\/admin\/produits\/[^/]+\/modifier$/.test(route.path) ? t('studio.editTitle') : null)
const groups = useWorkspaceNavigation()
const icons: Record<string,string> = {
  '/admin':'ph:squares-four',
  '/admin/produits':'ph:package',
  '/admin/categories':'ph:folder-simple',
  '/admin/promotions':'ph:tag',
  '/admin/parametres':'ph:gear-six',
  '/admin/compte':'ph:user-circle',
}
const account = useState<AdminSession['account']>('workspace-account')
const collapsed = useCookie<boolean>('sneaklab-sidebar', { default:()=>false, maxAge:60*60*24*365, sameSite:'lax' })
const layerKind = ref<'topbar' | 'sidebar' | 'account' | 'more'>('more')
const layerOpen = ref(false)
const anchor = shallowRef<HTMLElement | null>(null)
const layerId = useId()
const desktopLayer = computed(() => layerKind.value === 'topbar' || layerKind.value === 'sidebar')
const overlayGroups = computed(() => [
  { title:t('workspace.groups.catalog'), items:groups.value[1]!.items.slice(1) },
  { title:t('workspace.groups.store'), items:[...groups.value[2]!.items,{to:'/',label:t('workspace.viewStore')}] },
  { title:t('workspace.groups.account'), items:groups.value[3]!.items },
])

const root = useTemplateRef<HTMLElement>('root')
const { $gsap } = useNuxtApp()
let motion: gsap.Context | undefined
const signingOut = ref(false)
const logoutError = ref(false)
const accountName = computed(() => account.value?.name || t('workspace.adminRole'))
const initials = computed(() => account.value?.name?.split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toLocaleUpperCase('fr') || 'SL')
const { path, active, title:current } = useWorkspaceRoute(groups)
const breadcrumbGroup = computed(() => path.value === '/admin' ? undefined
  : groups.value.find(group => group.items.some(item => active(item.to)))?.label)
const moreActive = computed(() => ['/admin/categories','/admin/promotions','/admin/parametres','/admin/compte'].some(active))
const accountLinks = computed(() => [...groups.value[3]!.items,{to:'/',label:t('workspace.viewStore')}])

watch(() => route.fullPath, () => { layerOpen.value=false })

function openLayer(kind: typeof layerKind.value,event: MouseEvent) {
  if (layerOpen.value && layerKind.value === kind) {
    layerOpen.value=false
    return
  }
  anchor.value=event.currentTarget as HTMLElement
  layerKind.value=kind
  logoutError.value=false
  layerOpen.value=true
}
async function logout() {
  if (signingOut.value) return
  signingOut.value=true
  logoutError.value=false
  try {
    await $fetch('/api/admin/auth/logout',{method:'POST',body:{}})
    account.value=undefined
    await navigateTo('/admin/connexion',{replace:true})
  } catch { logoutError.value=true }
  finally { signingOut.value=false }
}

onMounted(() => {
  if (!$gsap || !root.value || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
  motion = $gsap.context(() => {
    $gsap.from('[data-workspace-enter]',{y:7,opacity:.72,duration:.28,ease:'power2.out',stagger:.048,clearProps:'transform,opacity'})
  },root.value)
})
onUnmounted(() => motion?.revert())
</script>

<template>
  <div ref="root" class="workspace street-objects" :data-collapsed="collapsed">
    <aside class="workspace-sidebar">
      <div class="workspace-sidebar-brand">
        <NuxtLink to="/admin" :aria-label="t('workspace.brandHome')">
          <img class="workspace-wordmark" src="/images/sneaklab-logo.webp" alt="SneakLab" width="1086" height="362">
          <span class="workspace-monogram" aria-hidden="true">SL</span>
        </NuxtLink>
        <div class="workspace-brand-caption"><span>{{ t('workspace.title') }}</span><span class="workspace-stripes" aria-hidden="true" /></div>
      </div>
      <nav class="workspace-groups" :aria-label="t('workspace.navigation')">
        <section v-for="(group,index) in groups" :key="group.label">
          <h2><span aria-hidden="true">0{{ index + 1 }}</span>{{ group.label }}</h2>
          <NuxtLink v-for="item in group.items" :key="item.to" :to="item.to" :class="{ 'is-current':active(item.to) }"
            :aria-label="item.label" :aria-current="path === item.to ? 'page' : undefined" :title="collapsed ? item.label : undefined">
            <Icon :name="icons[item.to] || 'ph:arrow-right'" aria-hidden="true" /><span>{{ item.label }}</span>
          </NuxtLink>
        </section>
      </nav>
      <button type="button" class="workspace-sidebar-account"  :aria-expanded="layerOpen && layerKind === 'sidebar'" :aria-controls="layerId" :aria-label="t('workspace.accountOptions')" @click="openLayer('sidebar',$event)">
        <span class="workspace-avatar" aria-hidden="true">{{ initials }}</span>
        <span class="workspace-sidebar-person"><strong>{{ accountName }}</strong><small>{{ t('workspace.adminRole') }}</small></span>
        <Icon name="ph:dots-three-bold" aria-hidden="true" />
      </button>
    </aside>

    <div class="workspace-view">
      <header class="workspace-topbar">
        <button class="workspace-icon-button" type="button" :aria-label="t(collapsed ? 'workspace.expand' : 'workspace.collapse')"
          :title="t(collapsed ? 'workspace.expand' : 'workspace.collapse')" :aria-expanded="!collapsed" @click="collapsed=!collapsed">
          <Icon :name="collapsed ? 'ph:sidebar-simple' : 'ph:sidebar'" aria-hidden="true" />
        </button>
        <span class="workspace-topbar-divider" aria-hidden="true" />
        <nav class="workspace-breadcrumb" :aria-label="t('workspace.breadcrumb')">
          <template v-if="breadcrumbGroup"><span>{{ breadcrumbGroup }}</span><span aria-hidden="true">/</span></template>
          <template v-if="studioTitle"><NuxtLink to="/admin/produits">{{ t('workspace.products') }}</NuxtLink><span aria-hidden="true">/</span></template>
          <strong aria-current="page">{{ studioTitle ?? current }}</strong>
        </nav>
        <NuxtLink to="/" class="workspace-button workspace-store-link">{{ t('workspace.viewStore') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></NuxtLink>
        <button type="button" class="workspace-avatar"  :aria-expanded="layerOpen && layerKind === 'topbar'" :aria-controls="layerId" :aria-label="t('workspace.accountOptions')" @click="openLayer('topbar',$event)">{{ initials }}</button>
      </header>
      <header class="workspace-mobile-top">
        <NuxtLink to="/admin" :aria-label="t('workspace.brandHome')">
          <img src="/images/sneaklab-logo.webp" alt="SneakLab" width="1086" height="362">
          <span>{{ t('workspace.title') }}</span>
        </NuxtLink>
        <button type="button" class="workspace-avatar" aria-haspopup="dialog" :aria-expanded="layerOpen && layerKind === 'account'" :aria-controls="layerId" :aria-label="t('workspace.accountOptions')" @click="openLayer('account',$event)">{{ initials }}</button>
      </header>
      <main id="workspace-main" class="workspace-main"><slot /></main>
    </div>

    <nav class="workspace-mobile-nav" :aria-label="t('workspace.navigation')">
      <NuxtLink to="/admin" :class="{'is-current':active('/admin')}"><Icon name="ph:squares-four" aria-hidden="true" />{{ t('workspace.start') }}</NuxtLink>
      <NuxtLink to="/admin/produits" :class="{'is-current':active('/admin/produits') && path !== '/admin/produits/nouveau'}"><Icon name="ph:package" aria-hidden="true" />{{ t('workspace.products') }}</NuxtLink>
      <NuxtLink class="workspace-mobile-add" to="/admin/produits/nouveau" :aria-label="t('workspace.addProduct')" :aria-current="path === '/admin/produits/nouveau' ? 'page' : undefined"><Icon name="ph:plus" aria-hidden="true" /></NuxtLink>
      <button type="button" :class="{'is-current':moreActive}" aria-haspopup="dialog" :aria-expanded="layerOpen && layerKind === 'more'" :aria-controls="layerId" @click="openLayer('more',$event)"><Icon name="ph:dots-three-outline" aria-hidden="true" />{{ t('workspace.more') }}</button>
    </nav>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId"
      :desktop="desktopLayer" :above="layerKind === 'sidebar'" :title="t(layerKind === 'more' ? 'workspace.title' : 'workspace.account')">
      <div v-if="layerKind !== 'more'" class="workspace-layer-identity">
        <span class="workspace-avatar" aria-hidden="true">{{ initials }}</span>
        <div><strong>{{ accountName }}</strong><span v-if="account?.email">{{ account.email }}</span><small>{{ t('workspace.adminRole') }}</small></div>
      </div>
      <nav v-if="layerKind === 'more'" :aria-label="t('workspace.navigation')" class="workspace-layer-groups">
        <section v-for="(group,index) in overlayGroups" :key="group.title">
          <h3>{{ group.title }}</h3>
          <NuxtLink v-for="item in group.items" :key="item.to" :to="item.to" class="workspace-layer-item" @click="layerOpen=false">
            <Icon :name="icons[item.to] || 'ph:arrow-up-right'" aria-hidden="true" /><span>{{ item.label }}</span>
            <Icon name="ph:caret-right" aria-hidden="true" />
          </NuxtLink>
          <button v-if="index === 2" type="button" class="workspace-layer-item workspace-layer-logout" :disabled="signingOut" @click="logout">
            <Icon name="ph:sign-out" aria-hidden="true" />{{ t('admin.logout') }}
          </button>
        </section>
      </nav>
      <nav v-else :aria-label="t('workspace.accountOptions')">
        <NuxtLink v-for="item in accountLinks" :key="item.to" :to="item.to" class="workspace-layer-item" @click="layerOpen=false">
          <Icon :name="icons[item.to] || 'ph:arrow-up-right'" aria-hidden="true" /><span>{{ item.label }}</span>
          <Icon name="ph:caret-right" aria-hidden="true" />
        </NuxtLink>
        <button type="button" class="workspace-layer-item workspace-layer-logout" :disabled="signingOut" @click="logout">
          <Icon name="ph:sign-out" aria-hidden="true" />{{ t('admin.logout') }}
        </button>
      </nav>
      <p v-if="logoutError" class="workspace-layer-error" role="alert">{{ t('admin.errors.auth_unavailable') }}</p>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-workspace.css"></style>
<style src="~/assets/css/admin-layers.css"></style>
<style src="~/assets/css/admin-controls.css"></style>

<style src="~/assets/css/product-studio.css"></style>
<style src="~/assets/css/product-configuration.css"></style>
