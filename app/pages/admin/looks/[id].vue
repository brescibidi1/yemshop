<script setup lang="ts">
import type { gsap } from 'gsap'
import { inventoryId } from '~~/shared/admin-inventory'
import { lookLimits, type AdminLook, type LookProduct } from '~~/shared/looks'

definePageMeta({ layout: 'workspace', middleware: 'admin', lookEditor: true, key: route => route.path,
  validate: route => typeof route.params.id === 'string' && (route.params.id === 'nouveau' || inventoryId.test(route.params.id)),
})
const route = useRoute()
const id = String(route.params.id)
const creating = id === 'nouveau'
const { t } = useI18n()
const { $gsap, $flip } = useNuxtApp()
const { data, status, refresh } = useFetch<{ look: AdminLook }>('/api/admin/looks', {
  key: 'admin-look:' + id, query: { id }, server: false, immediate: !creating,
})
const heading = computed(() => t(creating ? 'looks.new' : 'looks.edit'))
const form = reactive({ name: '', description: '', order: '0', visible: false })
const products = shallowRef<LookProduct[]>([])
const hydrated = ref(creating)
const revision = ref<string | null>(null)
const createId = ref('')
const picker = ref(false)
const pickerId = useId()
const discardId = useId()
const anchor = shallowRef<HTMLElement | null>(null)
const addButton = useTemplateRef<HTMLButtonElement>('add')
const backButton = useTemplateRef<HTMLAnchorElement>('back')
const root = useTemplateRef<HTMLElement>('editor')
const list = useTemplateRef<HTMLOListElement>('pieces')
const notice = useTemplateRef<HTMLElement>('notice')
const loading = ref(false)
const attempted = ref(false)
const error = ref('')
const success = ref('')
const mobileKeyboard = ref(false)
const discard = ref(false)
const dragging = ref(-1)
const dropIndex = ref(-1)
const announcement = ref('')
const snapshot = () => JSON.stringify([form.name, form.description, form.order, products.value.map(item => item.id)])
const saved = ref(snapshot())
const dirty = computed(() => saved.value !== snapshot())
const eligible = computed(() => products.value.length >= 2 && products.value.every(item => item.eligibility === 'eligible'))
const issue = computed(() => products.value.some(product => product.eligibility !== 'eligible'))
const validity = computed(() => ({ name: Boolean(form.name.trim() && form.name.trim().length <= lookLimits.name),
  order: /^\d{1,4}$/.test(form.order) && Number(form.order) <= lookLimits.order }))
const totals = computed(() => products.value.reduce((sum, item) => ({ min: sum.min + item.min, max: sum.max + item.max }), { min: 0, max: 0 }))
let motion: MediaQueryList | undefined
let context: gsap.Context | undefined
let flip: gsap.core.Timeline | undefined
let leave: ((allowed: boolean) => void) | undefined

useSeoMeta({ title: heading, robots: 'noindex, nofollow' })
function hydrate(look: AdminLook) {
  form.name = look.name
  form.description = look.description
  form.order = String(look.order)
  form.visible = look.visible
  products.value = look.products
  revision.value = look.revision
  saved.value = snapshot()
  hydrated.value = true
}
watch(data, result => { if (!hydrated.value && result?.look) hydrate(result.look) }, { immediate: true })

function editProducts(next: LookProduct[]) {
  flip?.progress(1)
  const before = list.value && context && !motion?.matches ? $flip.getState(list.value.children) : undefined
  products.value = next
  if (!before) return
  void nextTick(() => {
    if (!list.value || !context) return
    context.add(() => {
      flip = $flip.from(before, { targets: list.value!.children, duration: .23, ease: 'power2.out',
        onEnter: nodes => $gsap.from(nodes, { opacity: .4, duration: .16, clearProps: 'opacity' }),
      })
    })
  })
}
function openPicker(event: Event) {
  anchor.value = event.currentTarget as HTMLElement
  picker.value = true
}
function add(selected: LookProduct[]) {
  const distinct = new Map([...products.value, ...selected].map(item => [item.id, item]))
  editProducts([...distinct.values()].slice(0, lookLimits.products))
  picker.value = false
  announcement.value = t('looks.pieceCount', products.value.length)
}
async function move(from: number, to: number, focus = true) {
  if (from < 0 || to < 0 || to >= products.value.length || from === to) return
  const items = [...products.value]
  const [item] = items.splice(from, 1)
  if (!item) return
  items.splice(to, 0, item)
  editProducts(items)
  announcement.value = t('looks.moved', { name: item.name, index: to + 1 })
  if (focus) {
    await nextTick()
    const row = list.value?.children[to]
    const control = row?.querySelector<HTMLElement>(to < from ? '.look-up:enabled' : '.look-down:enabled')
    ;(control ?? row?.querySelector<HTMLElement>('button:enabled'))?.focus()
  }
}
function remove(index: number) {
  editProducts(products.value.filter((_, position) => position !== index))
  announcement.value = t('looks.pieceCount', products.value.length)
  void nextTick(() => {
    const row = list.value?.children[Math.min(index, products.value.length - 1)]
    const target = row?.querySelector<HTMLElement>('.look-remove') ?? addButton.value
    target?.focus()
  })
}
function drag(index: number, event: DragEvent) {
  dragging.value = index
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(index))
    const row = (event.currentTarget as HTMLElement).closest('li')
    if (row) event.dataTransfer.setDragImage(row, 24, 24)
  }
}
function dragEnd() { dragging.value = dropIndex.value = -1 }
function drop(index: number) {
  const source = dragging.value
  dragEnd()
  void move(source, index, false)
}

function notify() {
  void nextTick(() => {
    if (!notice.value || !context || motion?.matches) return
    context.add(() => $gsap.from(notice.value, { opacity: .55, y: 4, duration: .18, clearProps: 'opacity,transform' }))
  })
}
async function save(visible: boolean) {
  if (loading.value) return
  attempted.value = true
  error.value = success.value = ''
  if (!validity.value.name || !validity.value.order) {
    document.getElementById(validity.value.name ? 'look-order' : 'look-name')?.focus()
    return
  }
  if (visible && !eligible.value) { error.value = 'looks.notPublishable'; notify(); return }
  loading.value = true
  try {
    if (creating && !createId.value) createId.value = crypto.randomUUID()
    const { look } = await $fetch<{ look: AdminLook }>('/api/admin/looks', {
      method: 'POST', body: {
        id: creating ? createId.value : id, revision: revision.value, name: form.name, description: form.description,
        order: Number(form.order), visible, productIds: products.value.map(item => item.id),
      },
    })
    hydrate(look)
    attempted.value = false
    clearNuxtData('admin-looks')
    void refreshNuxtData('public-products')
    if (creating) await navigateTo('/admin/looks/' + look.id + '?enregistre=1', { replace: true })
    else { success.value = 'looks.saved'; notify() }
  } catch (cause) {
    const statusCode = (cause as { statusCode?: number }).statusCode
    error.value = statusCode === 409 ? 'looks.conflict' : statusCode === 422 ? 'looks.notPublishable' : 'looks.saveFailed'
    notify()
  } finally { loading.value = false }
}
if (route.query.enregistre === '1') success.value = 'looks.saved'

onBeforeRouteLeave(() => {
  if (!dirty.value) return true
  if (leave || loading.value) return false
  return new Promise<boolean>(resolve => { leave = resolve; discard.value = true })
})
function decide(allowed: boolean) {
  const callback = leave
  leave = undefined
  discard.value = false
  callback?.(allowed)
}
watch(discard, open => { if (!open && leave) decide(false) })

function measure() {
  const viewport = window.visualViewport
  const editing = document.activeElement?.matches('input:not([type=search]), textarea')
  mobileKeyboard.value = Boolean(editing && viewport && viewport.height < window.innerHeight - 100)
}
onMounted(() => {
  if (root.value && $gsap) {
    motion = matchMedia('(prefers-reduced-motion: reduce)')
    context = $gsap.context(() => {}, root.value)
  }
  window.visualViewport?.addEventListener('resize', measure)
  document.addEventListener('focusin', measure)
  document.addEventListener('focusout', measure)
})
onUnmounted(() => {
  context?.revert()
  window.visualViewport?.removeEventListener('resize', measure)
  document.removeEventListener('focusin', measure)
  document.removeEventListener('focusout', measure)
})
</script>

<template>
  <div ref="editor" class="looks-workspace look-studio street-objects" :data-keyboard="mobileKeyboard || undefined">
    <header class="look-heading look-studio-heading">
      <NuxtLink v-slot="{ href, navigate }" to="/admin/looks" custom>
        <a ref="back" :href="href" class="look-icon" :aria-label="t('looks.back')" @click="navigate"><Icon name="solar:alt-arrow-left-linear" mode="svg" aria-hidden="true" /></a>
      </NuxtLink>
      <div><h1>{{ heading }}</h1><p v-if="form.name.trim()">{{ form.name.trim() }}</p></div>
      <span v-if="hydrated" class="look-status" :data-state="form.visible ? (eligible ? 'online' : 'partial') : 'hidden'">
        {{ t(form.visible ? (eligible ? 'looks.state.online' : 'looks.state.partial') : 'looks.state.hidden') }}
      </span>
    </header>

    <div v-if="!hydrated && status !== 'error'" class="look-feedback" role="status">
      <Icon name="solar:gallery-wide-linear" mode="svg" aria-hidden="true" /><p>{{ t('looks.loadingOne') }}</p>
    </div>
    <div v-else-if="!hydrated" class="look-feedback" role="alert">
      <Icon name="solar:info-circle-linear" mode="svg" aria-hidden="true" /><p>{{ t('looks.loadFailed') }}</p>
      <button class="look-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
    </div>
    <template v-else>
      <p v-if="error || success" ref="notice" :role="error ? 'alert' : 'status'" class="look-notice" :data-error="Boolean(error) || undefined">{{ t(error || success) }}</p>

      <div class="look-studio-grid">
        <section class="look-composition" aria-labelledby="composition-title">
          <header class="look-section-title"><div><h2 id="composition-title">{{ t('looks.composition') }}</h2><p>{{ t('looks.pieceCount', products.length) }}</p></div>
            <button ref="add" class="look-button" type="button" :disabled="loading || products.length >= lookLimits.products" :aria-controls="pickerId" aria-haspopup="dialog" @click="openPicker">
              <Icon name="solar:add-circle-linear" mode="svg" aria-hidden="true" />{{ t('looks.addPieces') }}
            </button>
          </header>
          <AdminLookMosaic :products="products" studio />
          <ol v-if="products.length" ref="pieces" class="look-piece-list">
            <li v-for="(product, index) in products" :key="product.id" :data-flip-id="product.id"
              :data-drop="dropIndex === index && dragging !== index || undefined"
              @dragover.prevent="dropIndex = dragging >= 0 ? index : -1" @drop.prevent="drop(index)">
              <span class="look-drag" draggable="true" aria-hidden="true" @dragstart="drag(index, $event)" @dragend="dragEnd"><Icon name="solar:sort-vertical-linear" mode="svg" /></span>
              <span class="look-thumb"><AdminInventoryCover :src="product.image" /></span>
              <div class="look-piece-info"><strong>{{ product.name }}</strong>
                <small v-if="product.eligibility !== 'eligible'" class="look-warning">{{ t('looks.eligibility.' + product.eligibility) }}</small>
                <small v-else>{{ product.category }}</small>
              </div>
              <div class="look-piece-money"><AdminLookPrice :min="product.min" :max="product.max" /><small v-if="product.promotion" class="look-sale">{{ t('looks.promotion') }}</small></div>
              <div class="look-piece-actions">
                <button class="look-icon look-up" type="button" :disabled="index === 0 || loading" :aria-label="t('looks.up', { name: product.name })" @click="move(index, index - 1)"><Icon name="solar:alt-arrow-up-linear" mode="svg" aria-hidden="true" /></button>
                <button class="look-icon look-down" type="button" :disabled="index === products.length - 1 || loading" :aria-label="t('looks.down', { name: product.name })" @click="move(index, index + 1)"><Icon name="solar:alt-arrow-down-linear" mode="svg" aria-hidden="true" /></button>
                <button class="look-icon look-remove" type="button" :disabled="loading" :aria-label="t('looks.removePiece', { name: product.name })" @click="remove(index)"><Icon name="solar:close-circle-linear" mode="svg" aria-hidden="true" /></button>
              </div>
            </li>
          </ol>
          <span class="sr-only" role="status">{{ announcement }}</span>
        </section>

        <aside class="look-inspector" :aria-label="t('looks.details')">
          <section class="look-details" aria-labelledby="look-details-title">
            <h2 id="look-details-title">{{ t('looks.details') }}</h2>
            <label class="look-field" for="look-name">{{ t('looks.name') }}
              <input id="look-name" v-model="form.name" :disabled="loading" :maxlength="lookLimits.name" required :aria-invalid="attempted && !validity.name || undefined">
              <small v-if="attempted && !validity.name" class="look-danger">{{ t('looks.requiredName') }}</small>
            </label>
            <label class="look-field" for="look-description">{{ t('looks.description') }}
              <textarea id="look-description" v-model="form.description" :disabled="loading" :maxlength="lookLimits.description" rows="3" />
            </label>
            <label class="look-field look-order" for="look-order">{{ t('looks.displayOrder') }}
              <input id="look-order" v-model="form.order" :disabled="loading" inputmode="numeric" maxlength="4" :aria-invalid="attempted && !validity.order || undefined">
              <small :class="{ 'look-danger': attempted && !validity.order }">{{ t(attempted && !validity.order ? 'looks.invalidOrder' : 'looks.orderHint') }}</small>
            </label>
          </section>
          <section v-if="products.length" class="look-valuation" aria-labelledby="look-price-title">
            <div><h2 id="look-price-title">{{ t('looks.indicative') }}</h2><strong><AdminLookPrice :min="totals.min" :max="totals.max" /></strong></div>
            <p>{{ t(totals.min === totals.max ? 'looks.indicativeHint' : 'looks.indicativeVariants') }}</p>
          </section>
          <p v-if="issue" class="look-notice" data-error>{{ t('looks.ineligibleHint') }}</p>
        </aside>
      </div>

      <footer class="look-editor-actions">
        <button class="look-button" type="button" :disabled="loading" @click="save(false)">{{ t(form.visible ? 'looks.hide' : 'looks.saveHidden') }}</button>
        <button class="look-button look-primary" type="button" :aria-disabled="loading || undefined" :disabled="loading" @click="save(true)">
          {{ t(loading ? 'looks.saving' : form.visible ? 'looks.save' : 'looks.publish') }}
        </button>
      </footer>
    </template>

    <AdminWorkspaceLayer v-model="picker" v-model:anchor="anchor" :label="pickerId" :desktop="false" :above="false" appearance="shell" variant="filters"
      :title="t('looks.picker')" class="workspace-shell-layer look-layer look-picker-layer">
      <AdminLookPicker v-if="picker" :products="products" @confirm="add" />
    </AdminWorkspaceLayer>
    <AdminWorkspaceLayer v-model="discard" :label="discardId" :anchor="backButton" :desktop="false" :above="false" :center="true" appearance="shell" variant="options"
      :title="t('looks.discardTitle')" class="workspace-shell-layer look-layer">
      <p class="look-confirm-copy">{{ t('looks.discardCopy') }}</p>
      <div class="look-confirm-actions">
        <button class="look-button" type="button" @click="decide(false)">{{ t('looks.keepEditing') }}</button>
        <button class="look-button look-delete" type="button" @click="decide(true)">{{ t('looks.discard') }}</button>
      </div>
    </AdminWorkspaceLayer>
  </div>
</template>
