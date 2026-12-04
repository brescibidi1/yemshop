<script setup lang="ts">
import type { gsap } from 'gsap'
import { categorySearchKey, type AdminCategory } from '~~/shared/category'

definePageMeta({ layout: 'workspace', middleware: 'admin' })
const { t } = useI18n()
useSeoMeta({ title: () => t('workspace.categories'), robots: 'noindex, nofollow' })
const { data, status, error, refresh } = await useFetch<AdminCategory[]>('/api/admin/categories', { lazy: true, deep: false })
const { $gsap, $flip } = useNuxtApp()

const root = useTemplateRef<HTMLElement>('root')
const gallery = useTemplateRef<HTMLElement>('gallery')
const desktop = ref(false)
const query = ref('')
const visibility = ref<'all' | 'visible' | 'hidden'>('all')
const filters = ['all', 'visible', 'hidden'] as const
const categories = computed(() => data.value ?? [])
const counts = computed(() => {
  const visible = categories.value.filter(category => category.visible).length
  return { all: categories.value.length, visible, hidden: categories.value.length - visible }
})
const results = computed(() => {
  const term = categorySearchKey(query.value)
  return categories.value.filter(category =>
    (visibility.value === 'all' || (visibility.value === 'visible') === category.visible)
    && (!term || categorySearchKey(category.name + ' ' + category.slug).includes(term)))
})
const menuOpen = ref(false)
const menuId = useId()
const anchor = shallowRef<HTMLElement | null>(null)
const active = shallowRef<AdminCategory | null>(null)
const editor = ref(false)
const editing = shallowRef<AdminCategory | null>(null)
const confirm = ref<'hide' | 'delete' | ''>('')
const confirmDialog = useTemplateRef<HTMLDialogElement>('confirmDialog')
const order = shallowRef<AdminCategory[] | null>(null)
const displayed = computed(() => order.value ?? results.value)
const busy = ref(false)
const notice = ref('')
const failure = ref('')
let viewport: MediaQueryList | undefined
let motion: gsap.Context | undefined

function updateViewport() {
  desktop.value = viewport?.matches ?? false
  menuOpen.value = false
}

function showMenu(category: AdminCategory, event: MouseEvent) {
  if (menuOpen.value && active.value?.id === category.id) {
    menuOpen.value = false
    return
  }
  active.value = category
  anchor.value = event.currentTarget as HTMLElement
  menuOpen.value = true
}

function showEditor(category: AdminCategory | null) {
  menuOpen.value = false
  editing.value = category
  editor.value = true
}

function restoreTrigger() {
  void nextTick(() => anchor.value?.focus({ preventScroll: true }))
}

function closeEditor() {
  editor.value = false
  restoreTrigger()
}

async function saved() {
  closeEditor()
  notice.value = t('nativeCategories.saved')
  failure.value = ''
  await refresh()
}

function requireConfirmation(action: 'hide' | 'delete') {
  menuOpen.value = false
  confirm.value = action
  void nextTick(() => confirmDialog.value?.showModal())
}

function closeConfirmation() {
  if (busy.value) return
  confirmDialog.value?.close()
  confirm.value = ''
  restoreTrigger()
}

async function mutate(body: Record<string, unknown>, success: string) {
  if (busy.value) return false
  busy.value = true
  failure.value = ''
  notice.value = ''
  try {
    await $fetch('/api/admin/categories/actions', { method: 'POST', body })
    notice.value = t(success)
    await refresh()
    return true
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    failure.value = ['categoryHasProducts', 'categoryChanged'].includes(message ?? '') ? message! : 'categoryFailed'
    if (message === 'categoryChanged' || message === 'categoryHasProducts') await refresh()
    return false
  } finally {
    busy.value = false
  }
}

async function toggleVisibility() {
  const category = active.value
  if (!category) return
  menuOpen.value = false
  if (category.visible) requireConfirmation('hide')
  else await mutate({ action: 'visibility', id: category.id, version: category.updatedAt, visible: true }, 'nativeCategories.shown')
}

async function applyConfirmation() {
  const category = active.value
  const action = confirm.value
  if (!category || !action) return
  await mutate({ action: action === 'hide' ? 'visibility' : 'delete', id: category.id, version: category.updatedAt, visible: false },
    action === 'hide' ? 'nativeCategories.hiddenSuccess' : 'nativeCategories.deleted')
  closeConfirmation()
}

function move(index: number, delta: number) {
  const items = order.value
  if (!items || busy.value || index + delta < 0 || index + delta >= items.length) return
  const next = items.slice()
  const [item] = next.splice(index, 1)
  if (!item) return
  next.splice(index + delta, 0, item)
  const kids = gallery.value?.querySelectorAll('.category-card')
  const moveState = motion && kids?.length && !matchMedia('(prefers-reduced-motion: reduce)').matches
    ? $flip?.getState(kids, { simple: true }) : undefined
  order.value = next
  notice.value = t('nativeCategories.position', { name: item.name, position: index + delta + 1 })
  if (moveState) void nextTick(() => motion?.add(() => $flip.from(moveState, { duration: .23, ease: 'power2.out', simple: true })))
}

async function saveOrder() {
  if (!order.value) return
  if (await mutate({ action: 'order', ids: order.value.map(category => category.id) }, 'nativeCategories.orderSaved')) order.value = null
  else if (failure.value === 'categoryChanged') order.value = null
}

function animateGallery() {
  const cards = gallery.value?.querySelectorAll('.category-card')
  if (!motion || !cards?.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motion.add(() => $gsap.fromTo(cards, { y: 6, opacity: .72 }, {
    y: 0, opacity: 1, duration: .22, stagger: .025, ease: 'power2.out', overwrite: 'auto', clearProps: 'transform,opacity',
  }))
}

onMounted(() => {
  viewport = matchMedia('(min-width: 901px)')
  updateViewport()
  viewport.addEventListener('change', updateViewport)
  if ($gsap && root.value) {
    motion = $gsap.context(() => {}, root.value)
    animateGallery()
  }
})
watch([query, visibility, data], animateGallery, { flush: 'post' })
onUnmounted(() => {
  viewport?.removeEventListener('change', updateViewport)
  motion?.revert()
})
</script>

<template>
  <div ref="root" class="native-categories">
    <header class="category-heading">
      <div><h1>{{ t('workspace.categories') }}</h1><p>{{ t('nativeCategories.intro') }}</p></div>
      <button type="button" class="category-primary" @click="anchor = $event.currentTarget as HTMLElement; showEditor(null)">
        <Icon name="solar:add-circle-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.new') }}
      </button>
    </header>

    <div class="category-stats" :aria-label="t('nativeCategories.summary')">
      <dl>
        <div v-for="filter in filters" :key="filter" :data-state="filter">
          <dt><i aria-hidden="true" />{{ t('nativeCategories.stats.' + filter) }}</dt>
          <dd>{{ data ? counts[filter] : '—' }}</dd>
        </div>
      </dl>
    </div>

    <section class="category-work" aria-labelledby="category-work-title" :aria-busy="status === 'pending'">
      <div class="category-toolbar">
        <h2 id="category-work-title">{{ t(order ? 'nativeCategories.orderTitle' : 'nativeCategories.gallery') }}</h2>
        <template v-if="order">
          <p>{{ t('nativeCategories.orderHelp') }}</p>
          <div class="category-order-actions">
            <button type="button" class="category-secondary" :disabled="busy" @click="order = null; notice = ''">{{ t('nativeCategories.cancel') }}</button>
            <button type="button" class="category-primary" :disabled="busy" @click="saveOrder">{{ t('nativeCategories.saveOrder') }}</button>
          </div>
        </template>
        <template v-else>
          <label class="category-search">
            <span class="sr-only">{{ t('nativeCategories.search') }}</span>
            <Icon name="solar:magnifier-linear" mode="svg" aria-hidden="true" />
            <input v-model="query" type="search" :placeholder="t('nativeCategories.search')">
            <button v-if="query" type="button" class="category-icon-control" :aria-label="t('nativeCategories.clear')" @click="query = ''">
              <Icon name="solar:close-circle-linear" mode="svg" aria-hidden="true" />
            </button>
          </label>
          <div class="category-filters" role="group" :aria-label="t('nativeCategories.filterLabel')">
            <button v-for="filter in filters" :key="filter" type="button" :aria-pressed="visibility === filter" @click="visibility = filter">
              {{ t('nativeCategories.filters.' + filter) }}
            </button>
          </div>
          <button type="button" class="category-secondary category-order" :disabled="categories.length < 2" @click="order = categories.slice(); notice = ''; failure = ''">
            <Icon name="solar:sort-vertical-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.reorder') }}
          </button>
        </template>
      </div>

      <p v-if="notice" class="category-notice" role="status">{{ notice }}</p>
      <p v-if="failure" class="category-error" role="alert">{{ t('nativeCategories.errors.' + failure) }}</p>
      <div v-if="error" class="category-empty" role="alert">
        <Icon name="solar:danger-circle-bold-duotone" mode="svg" aria-hidden="true" />
        <div><strong>{{ t('nativeCategories.loadError') }}</strong></div>
        <button type="button" class="category-secondary" @click="refresh()">{{ t('admin.retry') }}</button>
      </div>
      <ul v-else-if="status === 'pending' && !data" class="category-gallery" aria-hidden="true">
        <li v-for="n in 4" :key="n" class="category-card category-skeleton"><i /><i /></li>
      </ul>
      <ul v-else-if="displayed.length" ref="gallery" class="category-gallery">
        <li v-for="(category, index) in displayed" :key="category.id" class="category-card" :data-flip-id="category.id">
          <div class="category-card-image">
            <img v-if="category.image" :src="category.image" alt="" loading="lazy" decoding="async">
            <div v-else><Icon name="solar:gallery-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.noPhoto') }}</div>
            <span v-if="order" class="category-rank">{{ index + 1 }}</span>
          </div>
          <div class="category-card-caption">
            <div class="category-card-copy">
              <h3>{{ category.name }}</h3>
              <p>{{ t('nativeCategories.products', category.productCount) }}</p>
            </div>
            <div v-if="order" class="category-move">
              <button type="button" class="category-icon-control" :disabled="busy || index === 0"
                :aria-label="t('nativeCategories.moveUp', { name: category.name })" @click="move(index, -1)"><Icon name="solar:alt-arrow-up-linear" mode="svg" aria-hidden="true" /></button>
              <button type="button" class="category-icon-control" :disabled="busy || index === displayed.length - 1"
                :aria-label="t('nativeCategories.moveDown', { name: category.name })" @click="move(index, 1)"><Icon name="solar:alt-arrow-down-linear" mode="svg" aria-hidden="true" /></button>
            </div>
            <button v-else type="button" class="category-icon-control category-item-menu"
              :aria-label="t('nativeCategories.itemActions', { name: category.name })"
              :aria-controls="menuId" :aria-expanded="menuOpen && active?.id === category.id" @click="showMenu(category, $event)">
              <Icon name="solar:menu-dots-linear" mode="svg" aria-hidden="true" />
            </button>
            <span class="category-badge" :data-visible="category.visible"><i aria-hidden="true" />{{ t(category.visible ? 'nativeCategories.visible' : 'nativeCategories.hidden') }}</span>
          </div>
        </li>
      </ul>
      <div v-else class="category-empty">
        <Icon name="solar:folder-2-bold-duotone" mode="svg" aria-hidden="true" />
        <div><strong>{{ t(categories.length ? 'nativeCategories.noResults' : 'nativeCategories.empty') }}</strong>
          <p>{{ t(categories.length ? 'nativeCategories.noResultsCopy' : 'nativeCategories.emptyCopy') }}</p></div>
        <button v-if="categories.length" type="button" class="category-secondary" @click="query = ''; visibility = 'all'">{{ t('nativeCategories.reset') }}</button>
      </div>
    </section>

    <AdminWorkspaceLayer v-model="menuOpen" v-model:anchor="anchor" :label="menuId" :desktop="desktop" :above="false"
      :title="active?.name ?? t('workspace.categories')" appearance="shell" variant="options" class="workspace-shell-layer category-menu">
      <nav v-if="active" :aria-label="t('nativeCategories.itemActions', { name: active.name })">
        <p v-if="desktop" class="category-menu-title">{{ active.name }}</p>
        <button type="button" class="workspace-layer-item" @click="showEditor(active)">
          <Icon name="solar:pen-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.edit') }}
        </button>
        <button type="button" class="workspace-layer-item" :disabled="busy" @click="toggleVisibility">
          <Icon :name="active.visible ? 'solar:eye-closed-linear' : 'solar:eye-linear'" mode="svg" aria-hidden="true" />
          {{ t(active.visible ? 'nativeCategories.hide' : 'nativeCategories.show') }}
        </button>
        <NuxtLink class="workspace-layer-item" :to="{ path: '/admin/produits', query: { category: active.id } }" @click="menuOpen = false">
          <Icon name="solar:box-minimalistic-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.associated') }}
        </NuxtLink>
        <button v-if="active.productCount === 0" type="button" class="workspace-layer-item category-menu-danger" @click="requireConfirmation('delete')">
          <Icon name="solar:trash-bin-trash-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.delete') }}
        </button>
        <p v-else class="category-menu-note">{{ t('nativeCategories.deleteBlocked') }}</p>
      </nav>
    </AdminWorkspaceLayer>

    <AdminCategoryEditor v-if="editor" :category="editing" @close="closeEditor" @saved="saved" />

    <dialog v-if="confirm" ref="confirmDialog" class="category-confirm" aria-labelledby="category-confirm-title" @cancel.prevent="closeConfirmation" @click.self="closeConfirmation">
      <div>
        <h2 id="category-confirm-title">{{ t(confirm === 'hide' ? 'nativeCategories.hideTitle' : 'nativeCategories.deleteTitle', { name: active?.name }) }}</h2>
        <p>{{ t(confirm === 'hide' ? 'nativeCategories.hideCopy' : 'nativeCategories.deleteCopy') }}</p>
        <div class="category-editor-actions">
          <button type="button" class="category-secondary" :disabled="busy" autofocus @click="closeConfirmation">{{ t('nativeCategories.cancel') }}</button>
          <button type="button" :class="confirm === 'delete' ? 'category-danger' : 'category-primary'" :disabled="busy" @click="applyConfirmation">
            {{ t(confirm === 'delete' ? 'nativeCategories.delete' : 'nativeCategories.hide') }}
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>

<style src="~/assets/css/admin-categories.css"></style>
