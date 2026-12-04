<script setup lang="ts">
import type { gsap } from 'gsap'
import { lookLimits, lookState, type AdminLook, type LookList } from '~~/shared/looks'

definePageMeta({ layout: 'workspace', middleware: 'admin' })
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const term = ref('')
const query = ref('')
const filter = ref('')
const page = ref(1)
const args = computed(() => ({ q: query.value, filter: filter.value, page: page.value }))
const { data, status, refresh } = useFetch<LookList>('/api/admin/looks', { key: 'admin-looks', query: args, server: false })
const options = computed(() => ['', 'online', 'hidden', 'attention'].map(value => ({ value, label: t('looks.filter.' + (value || 'all')) })))
const filtered = computed(() => Boolean(filter.value || query.value))
const activeLook = shallowRef<AdminLook>()
const anchor = shallowRef<HTMLElement | null>(null)
const menu = ref(false)
const confirm = ref(false)
const desktop = ref(false)
const menuId = useId()
const confirmId = useId()
const busy = ref(false)
const notice = ref('')
const failure = ref(false)
const canShow = computed(() => Boolean(activeLook.value && activeLook.value.products.length >= 2 && activeLook.value.products.every(product => product.eligibility === 'eligible')))
let delay: ReturnType<typeof setTimeout> | undefined
let context: gsap.Context | undefined
let entered = false

useSeoMeta({ title: () => t('looks.title'), robots: 'noindex, nofollow' })
watch(term, value => {
  clearTimeout(delay)
  delay = setTimeout(() => { page.value = 1; query.value = value.trim() }, 210)
})
function reset() {
  clearTimeout(delay)
  term.value = query.value = filter.value = ''
  page.value = 1
}
function openMenu(look: AdminLook, event: Event) {
  activeLook.value = look
  desktop.value = matchMedia('(min-width: 901px)').matches
  anchor.value = event.currentTarget as HTMLElement
  menu.value = true
}
function askDelete() {
  const trigger = anchor.value
  menu.value = false
  void nextTick(() => { anchor.value = trigger; confirm.value = true })
}
async function mutate(remove: boolean) {
  const look = activeLook.value
  if (!look || busy.value || (!remove && !look.visible && !canShow.value)) return
  busy.value = true
  menu.value = false
  notice.value = ''
  failure.value = false
  try {
    await $fetch('/api/admin/looks', {
      method: 'POST',
      body: remove ? { id: look.id, revision: look.revision, remove } : {
        id: look.id, revision: look.revision, name: look.name, description: look.description, order: look.order,
        productIds: look.productIds, visible: !look.visible,
      },
    })
    confirm.value = false
    notice.value = 'looks.' + (remove ? 'deleted' : look.visible ? 'hiddenFeedback' : 'publishedFeedback')
    await refresh()
    if (page.value > 1 && !data.value?.rows.length) page.value--
    void refreshNuxtData('public-products')
  } catch (error) {
    const result = error as { statusCode?: number }
    failure.value = true
    notice.value = result.statusCode === 409 ? 'looks.conflict' : result.statusCode === 422 ? 'looks.notPublishable' : 'looks.saveFailed'
    if (result.statusCode === 409) { confirm.value = false; await refresh() }
  } finally { busy.value = false }
}

onMounted(() => { if ($gsap && root.value) context = $gsap.context(() => {}, root.value) })
watch(data, value => {
  if (entered || !value?.rows.length || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  entered = true
  const items = root.value?.querySelectorAll('.look-card')
  if (items?.length) context.add(() => $gsap.from(items, { opacity: .65, y: 7, duration: .22, stagger: .025, clearProps: 'opacity,transform' }))
}, { flush: 'post' })
onUnmounted(() => { clearTimeout(delay); context?.revert() })
</script>

<template>
  <div ref="root" class="looks-workspace street-objects">
    <header class="look-heading">
      <div><h1>{{ t('looks.title') }}</h1><p>{{ t('looks.intro') }}</p></div>
      <NuxtLink class="look-button look-primary" to="/admin/looks/nouveau"><Icon name="solar:add-circle-linear" mode="svg" aria-hidden="true" />{{ t('looks.new') }}</NuxtLink>
    </header>

    <dl v-if="data" class="look-ledger" :aria-label="t('looks.stats')">
      <div><Icon name="solar:gallery-wide-bold-duotone" mode="svg" aria-hidden="true" /><dt>{{ t('looks.total') }}</dt><dd>{{ data.total }}</dd></div>
      <div><Icon name="solar:shop-linear" mode="svg" aria-hidden="true" /><dt>{{ t('looks.visible') }}</dt><dd>{{ data.visible }}</dd></div>
      <div><Icon name="solar:info-circle-linear" mode="svg" aria-hidden="true" /><dt>{{ t('looks.attention') }}</dt><dd>{{ data.attention }}</dd></div>
    </dl>

    <p v-if="notice && !confirm" class="look-notice" :data-error="failure || undefined" :role="failure ? 'alert' : 'status'">{{ t(notice) }}</p>

    <section class="look-board" aria-labelledby="look-board-title">
      <div class="look-board-header">
        <h2 id="look-board-title">{{ t('looks.gallery') }}</h2>
        <div class="look-toolbar">
          <label class="look-search"><Icon name="solar:magnifier-linear" mode="svg" aria-hidden="true" /><input v-model="term" type="search" maxlength="100" :aria-label="t('looks.search')" :placeholder="t('looks.search')"></label>
          <StreetSelect :model-value="filter" :options="options" :label="t('looks.visibility')" appearance="native" hide-label @update:model-value="filter = $event ?? ''; page = 1" />
          <button v-if="filtered" class="look-icon" type="button" :aria-label="t('inventory.clearFilters')" @click="reset"><Icon name="solar:restart-linear" mode="svg" aria-hidden="true" /></button>
        </div>
      </div>

      <div v-if="status === 'idle' || status === 'pending'" class="look-feedback" role="status">
        <Icon name="solar:gallery-wide-linear" mode="svg" aria-hidden="true" /><p>{{ t('looks.loading') }}</p>
      </div>
      <div v-else-if="status === 'error'" class="look-feedback" role="alert">
        <Icon name="solar:info-circle-linear" mode="svg" aria-hidden="true" /><p>{{ t('looks.loadFailed') }}</p>
        <button class="look-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
      </div>
      <div v-else-if="!data?.rows.length" class="look-feedback look-empty">
        <Icon name="solar:gallery-wide-bold-duotone" mode="svg" aria-hidden="true" />
        <h3>{{ t(filtered ? 'looks.noMatches' : 'looks.empty') }}</h3>
        <p v-if="!filtered">{{ t('looks.emptyCopy') }}</p>
        <button v-if="filtered" class="look-button" type="button" @click="reset">{{ t('inventory.clearFilters') }}</button>
        <NuxtLink v-else class="look-button" to="/admin/looks/nouveau">{{ t('looks.new') }}</NuxtLink>
      </div>
      <div v-else class="look-gallery">
        <article v-for="look in data.rows" :key="look.id" class="look-card">
          <NuxtLink class="look-card-link" :to="'/admin/looks/' + look.id" :aria-label="t('looks.editName', { name: look.name })">
            <AdminLookMosaic :products="look.products" />
          </NuxtLink>
          <div class="look-card-caption">
            <div><h3><NuxtLink :to="'/admin/looks/' + look.id">{{ look.name }}</NuxtLink></h3>
              <p>{{ t('looks.pieceCount', look.products.length) }} <span>·</span> {{ t('looks.position', { order: look.order }) }}</p>
            </div>
            <span class="look-status" :data-state="lookState(look)">{{ t('looks.state.' + lookState(look)) }}</span>
          </div>
          <button class="look-icon look-more" type="button" :aria-label="t('looks.actionsFor', { name: look.name })"
            :aria-controls="menuId" :aria-expanded="menu && activeLook?.id === look.id" @click="openMenu(look, $event)">
            <Icon name="solar:menu-dots-linear" mode="svg" aria-hidden="true" />
          </button>
        </article>
      </div>
      <div v-if="page > 1 || (data?.matches ?? 0) > lookLimits.page" class="look-pagination">
        <button class="look-button" type="button" :disabled="page === 1" @click="page--">{{ t('inventory.prev') }}</button>
        <button class="look-button" type="button" :disabled="page * lookLimits.page >= (data?.matches ?? 0)" @click="page++">{{ t('inventory.next') }}</button>
      </div>
    </section>

    <AdminWorkspaceLayer v-model="menu" v-model:anchor="anchor" :label="menuId" :desktop="desktop" :above="false" appearance="shell" variant="options"
      :title="activeLook?.name || t('looks.title')" class="workspace-shell-layer look-layer">
      <div v-if="activeLook" class="workspace-layer-section">
        <NuxtLink class="workspace-layer-item" :to="'/admin/looks/' + activeLook.id"><Icon name="solar:pen-linear" mode="svg" aria-hidden="true" />{{ t('looks.edit') }}</NuxtLink>
        <button v-if="activeLook.visible || canShow" class="workspace-layer-item" type="button" :disabled="busy" @click="mutate(false)">
          <Icon :name="activeLook.visible ? 'solar:eye-closed-linear' : 'solar:eye-linear'" mode="svg" aria-hidden="true" />{{ t(activeLook.visible ? 'looks.hide' : 'looks.publish') }}
        </button>
        <button class="workspace-layer-item look-danger" type="button" :disabled="busy" @click="askDelete">
          <Icon name="solar:trash-bin-trash-linear" mode="svg" aria-hidden="true" />{{ t('looks.delete') }}
        </button>
      </div>
    </AdminWorkspaceLayer>
    <AdminWorkspaceLayer v-model="confirm" :label="confirmId" :anchor="anchor" :desktop="false" :above="false" :center="desktop" appearance="shell" variant="options"
      :title="t('looks.deleteTitle')" class="workspace-shell-layer look-layer">
      <p class="look-confirm-copy">{{ t('looks.deleteCopy', { name: activeLook?.name }) }}</p>
      <p v-if="notice && failure" class="look-notice" data-error role="alert">{{ t(notice) }}</p>
      <div class="look-confirm-actions">
        <button class="look-button" type="button" :disabled="busy" @click="confirm = false">{{ t('inventory.cancel') }}</button>
        <button class="look-button look-delete" type="button" :disabled="busy" @click="mutate(true)">{{ t(busy ? 'looks.saving' : 'looks.delete') }}</button>
      </div>
    </AdminWorkspaceLayer>
  </div>
</template>
