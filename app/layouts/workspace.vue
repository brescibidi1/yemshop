<script setup lang="ts">
import type { gsap } from 'gsap'
import type { AdminSession } from '~~/shared/admin-validation'

const { t } = useI18n()
const route = useRoute()
const groups = useWorkspaceNavigation()
const icons: Record<string,string> = {
  '/admin':'ph:house',
  '/admin/produits':'ph:package',
  '/admin/categories':'ph:folder-simple',
  '/admin/promotions':'ph:tag',
  '/admin/parametres':'ph:gear-six',
  '/admin/compte':'ph:user',
}
const account = useState<AdminSession['account']>('workspace-account')
const collapsed = useCookie<boolean>('sneaklab-sidebar', { default:()=>false, maxAge:60*60*24*365, sameSite:'lax' })
const overlay = ref<'account' | 'more' | null>(null)
const overlayPlacement = ref<'center' | 'bottom'>('center')
const sheetOpen = computed({get:()=>overlay.value !== null,set:(open:boolean)=>{if (!open) overlay.value=null}})
const root = useTemplateRef<HTMLElement>('root')
const { $gsap } = useNuxtApp()
let motion: gsap.Context | undefined
const signingOut = ref(false)
const logoutError = ref(false)
const accountName = computed(() => account.value?.name || t('workspace.adminRole'))
const initials = computed(() => account.value?.name?.split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toLocaleUpperCase('fr') || 'SL')
const active = (path: string) => path === '/admin' ? route.path === path : route.path === path || route.path.startsWith(path + '/')
const current = computed(() => route.path === '/admin/produits/nouveau' ? t('workspace.addProduct')
  : groups.value.flatMap(group=>group.items).find(item=>active(item.to))?.label || t('workspace.home'))

watch(() => route.path, () => { overlay.value=null })
function openOverlay(kind: 'account' | 'more') {
  overlayPlacement.value = kind === 'more' ? 'bottom' : 'center'
  overlay.value = kind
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
            :aria-label="item.label" :title="collapsed ? item.label : undefined">
            <Icon :name="icons[item.to] || 'ph:arrow-right'" aria-hidden="true" /><span>{{ item.label }}</span>
          </NuxtLink>
        </section>
      </nav>
      <button type="button" class="workspace-sidebar-account" aria-haspopup="dialog" :aria-label="t('workspace.accountOptions')" @click="openOverlay('account')">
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
        <nav class="workspace-breadcrumb" :aria-label="t('workspace.breadcrumb')">
          <NuxtLink to="/admin" :aria-label="t('workspace.home')"><Icon name="ph:house" aria-hidden="true" /></NuxtLink>
          <span aria-hidden="true">/</span><span>{{ t('workspace.groups.work') }}</span>
          <span aria-hidden="true">/</span><strong aria-current="page">{{ current }}</strong>
        </nav>
        <NuxtLink to="/" class="workspace-button workspace-store-link">{{ t('workspace.viewStore') }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></NuxtLink>
        <button type="button" class="workspace-avatar" aria-haspopup="dialog" :aria-label="t('workspace.accountOptions')" @click="openOverlay('account')">{{ initials }}</button>
      </header>
      <header class="workspace-mobile-top">
        <NuxtLink to="/admin" :aria-label="t('workspace.brandHome')">
          <img src="/images/sneaklab-logo.webp" alt="SneakLab" width="1086" height="362">
          <span>{{ t('workspace.title') }}</span>
        </NuxtLink>
        <button type="button" class="workspace-avatar" aria-haspopup="dialog" :aria-label="t('workspace.accountOptions')" @click="openOverlay('account')">{{ initials }}</button>
      </header>
      <main id="workspace-main" class="workspace-main"><slot /></main>
    </div>

    <nav class="workspace-mobile-nav" :aria-label="t('workspace.navigation')">
      <NuxtLink to="/admin" :class="{'is-current':active('/admin')}"><Icon name="ph:house" aria-hidden="true" />{{ t('workspace.start') }}</NuxtLink>
      <NuxtLink to="/admin/produits" :class="{'is-current':active('/admin/produits') && route.path !== '/admin/produits/nouveau'}"><Icon name="ph:package" aria-hidden="true" />{{ t('workspace.products') }}</NuxtLink>
      <NuxtLink class="workspace-mobile-add" to="/admin/produits/nouveau" :aria-label="t('workspace.addProduct')"><Icon name="ph:plus-bold" aria-hidden="true" /></NuxtLink>
      <button type="button" aria-haspopup="dialog" :aria-expanded="overlay === 'more'" @click="openOverlay('more')"><Icon name="ph:squares-four" aria-hidden="true" />{{ t('workspace.more') }}</button>
    </nav>

    <StreetDialog v-model="sheetOpen" :placement="overlayPlacement" :title="t(overlayPlacement === 'bottom' ? 'workspace.more' : 'workspace.account')" class="workspace-dialog">
      <p v-if="overlay === 'account'" class="workspace-dialog-identity"><strong>{{ accountName }}</strong><span>{{ account?.email }}</span></p>
      <div class="workspace-dialog-links">
        <template v-if="overlayPlacement === 'bottom'">
          <NuxtLink v-for="item in [...groups[1]!.items.slice(1),...groups[2]!.items]" :key="item.to" :to="item.to" @click="sheetOpen=false">
            <Icon :name="icons[item.to] || 'ph:arrow-right'" aria-hidden="true" />{{ item.label }}
          </NuxtLink>
        </template>
        <NuxtLink to="/admin/compte" @click="sheetOpen=false"><Icon name="ph:user" aria-hidden="true" />{{ t('workspace.account') }}</NuxtLink>
        <NuxtLink to="/" @click="sheetOpen=false"><Icon name="ph:arrow-up-right" aria-hidden="true" />{{ t('workspace.viewStore') }}</NuxtLink>
        <button type="button" :disabled="signingOut" @click="logout"><Icon name="ph:sign-out" aria-hidden="true" />{{ t('admin.logout') }}</button>
      </div>
      <p v-if="logoutError" role="alert">{{ t('admin.errors.auth_unavailable') }}</p>
    </StreetDialog>
  </div>
</template>

<style src="~/assets/css/admin-workspace.css"></style>
