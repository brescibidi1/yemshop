<script setup lang="ts">
import type { gsap } from 'gsap'
import type { AdminSession } from '~~/shared/admin-validation'
import { workspaceDestinationIcons } from '~~/shared/workspace-navigation-icons'

const { t } = useI18n()
const route = useRoute()
const groups = useWorkspaceNavigation()
const { path, active, title: current } = useWorkspaceRoute(groups)
const studioTitle = computed(() => path.value === '/admin/produits/nouveau' ? t('studio.newTitle')
  : /^\/admin\/produits\/[^/]+\/modifier$/.test(path.value) ? t('studio.editTitle') : null)
const lookEditor = computed(() => route.meta.lookEditor === true)
const breadcrumbGroup = computed(() => path.value === '/admin' ? undefined
  : groups.value.find(group => group.items.some(item => active(item.to)))?.label)
const storeLink = computed(() => ({ to: '/', label: t('workspace.viewStore') }))
const primaryGroups = computed(() => groups.value.slice(0, 2))
const settings = computed(() => ({ ...groups.value[2]!.items[0]!, label: t('workspace.settings') }))
const profile = computed(() => groups.value[3]!.items[0]!)
const catalogItems = computed(() => groups.value[1]!.items.slice(1))
const moreActive = computed(() => [...catalogItems.value, settings.value, profile.value].some(item => active(item.to)))
const mobileDestinations = computed(() => [
  { to: '/admin', label: t('workspace.start') },
  { to: '/admin/produits', label: t('workspace.products') },
])

const account = useState<AdminSession['account']>('workspace-account')
const accountName = computed(() => account.value?.name || t('workspace.adminRole'))
const initials = computed(() => {
  const name = account.value?.name?.trim() || account.value?.email?.split('@')[0]
  return name?.split(/[\s._-]+/).filter(Boolean).slice(0, 2)
    .map(part => Array.from(part)[0]).join('').toLocaleUpperCase('fr')
})

const layerKind = ref<'rail' | 'account' | 'more'>('more')
const layerOpen = ref(false)
const anchor = shallowRef<HTMLElement | null>(null)
const layerId = useId()
const desktopLayer = computed(() => layerKind.value === 'rail')
const moreOpen = computed(() => layerOpen.value && layerKind.value === 'more')
const dockIndex = computed(() => moreActive.value || moreOpen.value ? 2 : active('/admin/produits') ? 1 : 0)
const sheetLinks = computed(() => layerKind.value === 'more' ? [settings.value, profile.value, storeLink.value] : [profile.value, storeLink.value])
const signingOut = ref(false)
const logoutError = ref(false)

const root = useTemplateRef<HTMLElement>('root')
const rail = useTemplateRef<HTMLElement>('rail')
const tooltip = shallowRef<{ trigger: HTMLElement; label: string; y: number } | null>(null)
const { $gsap } = useNuxtApp()
let motion: gsap.Context | undefined
let desktopViewport: MediaQueryList | undefined
let reducedMotion: MediaQueryList | undefined

function destinationIcon(to: string, selected = false) {
  const name = to === '/' ? 'shop' : workspaceDestinationIcons[to]
  return `solar:${name}-${selected ? 'bold-duotone' : 'linear'}`
}

function showTooltip(event: PointerEvent | FocusEvent, label: string) {
  const trigger = event.currentTarget as HTMLElement
  if (!rail.value || layerOpen.value || (event instanceof PointerEvent && event.pointerType === 'touch')
    || (event.type === 'focus' && !trigger.matches(':focus-visible'))) return
  const rect = trigger.getBoundingClientRect()
  const y = rect.top + rect.height / 2 - rail.value.getBoundingClientRect().top
  tooltip.value = { trigger, label, y }
}

function dismissTooltip(event?: Event) {
  if (!event || tooltip.value?.trigger === event.currentTarget) tooltip.value = null
}

function closeLayer() {
  layerOpen.value = false
  dismissTooltip()
}

watch(() => route.fullPath, closeLayer)

function openLayer(kind: typeof layerKind.value, event: MouseEvent) {
  dismissTooltip()
  if (layerOpen.value && layerKind.value === kind) return closeLayer()
  anchor.value = event.currentTarget as HTMLElement
  layerKind.value = kind
  logoutError.value = false
  layerOpen.value = true
}

async function logout() {
  if (signingOut.value) return
  signingOut.value = true
  logoutError.value = false
  try {
    await $fetch('/api/admin/auth/logout', { method: 'POST', body: {} })
    account.value = undefined
    await navigateTo('/admin/connexion', { replace: true })
  } catch {
    logoutError.value = true
  } finally {
    signingOut.value = false
  }
}

onMounted(() => {
  desktopViewport = window.matchMedia('(min-width: 901px)')
  desktopViewport.addEventListener('change', closeLayer)
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if (!$gsap || !root.value) return
  const entranceTargets = root.value.querySelectorAll('[data-workspace-enter]')
  motion = $gsap.context(() => {
    if (!reducedMotion?.matches && entranceTargets.length) {
      $gsap.from(entranceTargets, { y: 7, opacity: .72, duration: .28, ease: 'power2.out', stagger: .048, clearProps: 'transform,opacity' })
    }
  }, root.value)
})

watch(dockIndex, () => {
  if (!motion || desktopViewport?.matches || reducedMotion?.matches) return
  const icon = root.value?.querySelector('.workspace-dock-module .is-current .iconify')
  if (icon) motion.add(() => $gsap.from(icon, { y: 2, opacity: .72, duration: .18, ease: 'power2.out', overwrite: true, clearProps: 'transform,opacity' }))
}, { flush: 'post' })

onUnmounted(() => {
  desktopViewport?.removeEventListener('change', closeLayer)
  motion?.revert()
})
</script>

<template>
  <div ref="root" class="workspace street-objects" :data-look-editor="lookEditor || undefined">
    <aside ref="rail" class="workspace-rail" @keydown.esc="dismissTooltip()">
      <nav class="workspace-rail-nav" :aria-label="t('workspace.navigation')" @scroll.passive="dismissTooltip()">
        <div v-for="group in primaryGroups" :key="group.label" class="workspace-rail-group" role="group" :aria-label="group.label">
          <NuxtLink v-for="item in group.items" :key="item.to" :to="item.to" class="workspace-rail-control"
            :class="{ 'is-current': active(item.to) }" :aria-label="item.label"
            :aria-current="path === item.to ? 'page' : active(item.to) ? 'location' : undefined"
            @pointerenter="showTooltip($event, item.label)" @pointerleave="dismissTooltip"
            @focus="showTooltip($event, item.label)" @blur="dismissTooltip">
            <Icon :name="destinationIcon(item.to, active(item.to))" mode="svg" aria-hidden="true" />
          </NuxtLink>
        </div>
        <div class="workspace-rail-group workspace-rail-utilities">
          <NuxtLink :to="settings.to" class="workspace-rail-control" :class="{ 'is-current': active(settings.to) }"
            :aria-label="settings.label" :aria-current="active(settings.to) ? 'page' : undefined"
            @pointerenter="showTooltip($event, settings.label)" @pointerleave="dismissTooltip"
            @focus="showTooltip($event, settings.label)" @blur="dismissTooltip">
            <Icon :name="destinationIcon(settings.to, active(settings.to))" mode="svg" aria-hidden="true" />
          </NuxtLink>
          <button type="button" class="workspace-rail-control workspace-rail-account" :class="{ 'is-current': active(profile.to) }"
            :aria-expanded="layerOpen && desktopLayer" :aria-controls="layerId" :aria-label="t('workspace.accountOptions')"
            @pointerenter="showTooltip($event, t('workspace.account'))" @pointerleave="dismissTooltip"
            @focus="showTooltip($event, t('workspace.account'))" @blur="dismissTooltip" @click="openLayer('rail', $event)">
            <span v-if="initials" class="workspace-avatar" aria-hidden="true">{{ initials }}</span>
            <Icon v-else :name="destinationIcon(profile.to, active(profile.to))" mode="svg" aria-hidden="true" />
          </button>
        </div>
      </nav>
      <span v-if="tooltip" class="workspace-rail-tooltip" :style="{ top: tooltip.y + 'px' }" aria-hidden="true">{{ tooltip.label }}</span>
    </aside>

    <div class="workspace-view">
      <header class="workspace-topbar">
        <AdminWorkspaceBrand />
        <nav class="workspace-breadcrumb" :aria-label="t('workspace.breadcrumb')">
          <template v-if="breadcrumbGroup">
            <span>{{ breadcrumbGroup }}</span><Icon name="solar:alt-arrow-right-linear" mode="svg" aria-hidden="true" />
          </template>
          <template v-if="studioTitle">
            <NuxtLink to="/admin/produits">{{ t('workspace.products') }}</NuxtLink><Icon name="solar:alt-arrow-right-linear" mode="svg" aria-hidden="true" />
          </template>
          <strong aria-current="page">{{ studioTitle ?? current }}</strong>
        </nav>
        <NuxtLink :to="storeLink.to" class="workspace-store-link">
          <Icon name="solar:shop-linear" mode="svg" aria-hidden="true" />{{ storeLink.label }}
        </NuxtLink>
      </header>
      <header v-if="!lookEditor" class="workspace-mobile-top">
        <AdminWorkspaceBrand />
        <strong class="workspace-mobile-context">{{ studioTitle ?? current }}</strong>
        <button type="button" class="workspace-mobile-account" aria-haspopup="dialog"
          :aria-expanded="layerOpen && layerKind === 'account'" :aria-controls="layerId"
          :aria-label="t('workspace.accountOptions')" @click="openLayer('account', $event)">
          <span v-if="initials" class="workspace-avatar" aria-hidden="true">{{ initials }}</span>
          <Icon v-else name="solar:user-circle-linear" mode="svg" aria-hidden="true" />
        </button>
      </header>
      <main id="workspace-main" class="workspace-main"><slot /></main>
    </div>

    <div v-if="!lookEditor" class="workspace-mobile-nav">
      <nav class="workspace-dock-module" :aria-label="t('workspace.navigation')" :style="{ '--dock-index': dockIndex }">
        <NuxtLink v-for="item in mobileDestinations" :key="item.to" :to="item.to"
          :class="{ 'is-current': active(item.to) }" :aria-current="path === item.to ? 'page' : active(item.to) ? 'location' : undefined">
          <Icon :name="destinationIcon(item.to, active(item.to))" mode="svg" aria-hidden="true" />{{ item.label }}
        </NuxtLink>
        <button type="button" :class="{ 'is-current': moreActive || moreOpen }" aria-haspopup="dialog"
          :aria-expanded="moreOpen" :aria-controls="layerId" @click="openLayer('more', $event)">
          <Icon :name="moreActive || moreOpen ? 'solar:menu-dots-bold-duotone' : 'solar:menu-dots-linear'" mode="svg" aria-hidden="true" />{{ t('workspace.more') }}
        </button>
      </nav>
      <NuxtLink class="workspace-mobile-add" to="/admin/produits/nouveau" :aria-label="t('workspace.addProduct')">
        <Icon name="solar:add-circle-linear" mode="svg" aria-hidden="true" />
      </NuxtLink>
    </div>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId" appearance="shell" class="workspace-shell-layer"
      :desktop="desktopLayer" :above="false" :title="t(layerKind === 'more' ? 'workspace.more' : 'workspace.account')">
      <div class="workspace-layer-identity">
        <span class="workspace-avatar" aria-hidden="true">
          <template v-if="initials">{{ initials }}</template>
          <Icon v-else name="solar:user-circle-linear" mode="svg" />
        </span>
        <div>
          <strong>{{ accountName }}</strong>
          <span v-if="account?.email">{{ account.email }}</span>
          <small>{{ t('workspace.adminRole') }}</small>
        </div>
      </div>
      <nav v-if="layerKind === 'more'" class="workspace-layer-section" :aria-label="t('workspace.groups.catalog')">
        <h3>{{ t('workspace.groups.catalog') }}</h3>
        <NuxtLink v-for="item in catalogItems" :key="item.to" :to="item.to" class="workspace-layer-item"
          :aria-current="path === item.to ? 'page' : undefined" @click="closeLayer">
          <Icon :name="destinationIcon(item.to, active(item.to))" mode="svg" aria-hidden="true" />{{ item.label }}
        </NuxtLink>
      </nav>
      <nav class="workspace-layer-section" :aria-label="t('workspace.accountOptions')">
        <h3 v-if="layerKind === 'more'">{{ t('workspace.title') }}</h3>
        <NuxtLink v-for="item in sheetLinks" :key="item.to" :to="item.to" class="workspace-layer-item"
          :aria-current="path === item.to ? 'page' : undefined" @click="closeLayer">
          <Icon :name="destinationIcon(item.to, active(item.to))" mode="svg" aria-hidden="true" />{{ item.label }}
        </NuxtLink>
      </nav>
      <button type="button" class="workspace-layer-item workspace-layer-logout" :disabled="signingOut" @click="logout">
        <Icon name="solar:logout-2-linear" mode="svg" aria-hidden="true" />{{ t('admin.logout') }}
      </button>
      <p v-if="logoutError" class="workspace-layer-error" role="alert">{{ t('admin.errors.auth_unavailable') }}</p>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-workspace.css"></style>
<style src="~/assets/css/admin-layers.css"></style>
<style src="~/assets/css/admin-controls.css"></style>
<style src="~/assets/css/product-studio.css"></style>
<style src="~/assets/css/product-configuration.css"></style>
<style src="~/assets/css/admin-bento.css"></style>
