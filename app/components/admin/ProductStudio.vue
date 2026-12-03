<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'
import { configuredAvailability } from '~~/shared/product-configuration'
import { studioMoney, studioSections, studioSlugPattern, type StudioCategory, type StudioSection } from '~~/shared/product-studio'

const props = defineProps<{ id?: string }>()
const { t, product, categories, editor, dirty, attempted, manualSlug, notice, price, validPromo, identityReady, pricingReady, status, error, refresh, setName, save } = useProductStudio(props.id)
const media = useProductMedia(product)
const configuration = useStudioConfiguration(product)
const configurationPreview = computed(() => ({ ...configuration.model.value, variants:configuration.variants.value }))
const publishPending = ref(false)
const { coverImage, dirty: mediaDirty, busy: mediaBusy } = media
const submitting = ref(false)
const unsaved = computed(() => dirty.value || mediaDirty.value || configuration.dirty.value)
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const panel = useTemplateRef<HTMLElement>('panel')
const section = ref<StudioSection>('identity')
const configurationSection = computed<StudioSection>(() => ['variants','availability','details'].includes(section.value) ? section.value : 'variants')
const index = computed(() => studioSections.indexOf(section.value))
const advancedTrigger = useTemplateRef<HTMLButtonElement>('advancedTrigger')
const advancedDraft = reactive({ reference: '', slug: '' })
const advancedChecked = ref(false)
const missingReference = computed(() => Boolean(props.id && !advancedDraft.reference.trim()))
const invalidAddress = computed(() => (advancedDraft.slug !== editor.slug || Boolean(editor.name.trim()))
  && !studioSlugPattern.test(advancedDraft.slug))
const customAdvanced = computed(() => Boolean((editor.reference.trim() && editor.reference !== product.value?.reference)
  || (manualSlug.value && editor.slug && (!product.value || editor.slug !== product.value.slug))))
const archived = computed(() => product.value?.publication === 'archived')
const category = computed(() => categories.value.find(item => item.id === editor.categoryId))
const liveCategoryInvalid = computed(() => product.value?.publication === 'published' && !category.value?.is_visible)
const options = computed(() => categories.value.map(item => ({
  value: item.id, label: item.name,
  description: item.is_visible ? undefined : t('studio.hidden'),
  disabled: product.value?.publication === 'published' && !item.is_visible,
})))
const title = computed(() => t(props.id ? 'studio.editTitle' : 'studio.newTitle'))
const mayPublish = computed(() => !product.value || product.value.publication === 'draft')
const last = computed(() => index.value === studioSections.length - 1)
const locked = computed(() => submitting.value || mediaBusy.value || archived.value)
const mobileSaveLabel = computed(() => t(mayPublish.value ? 'studio.shell.draft' : 'studio.shell.save'))
const visibleIdentity = computed(() => editor.name.trim() || t(props.id ? 'studio.editIntro' : 'studio.newIntro'))
const availability = computed(() => configuredAvailability(configurationPreview.value))
const sectionLabel = (item: StudioSection) => t(item === 'identity' ? 'studio.identityTitle' : 'studio.sections.' + item)
const stepNumber = (position: number) => String(position + 1).padStart(2, '0')
const saveLabel = computed(() => t(submitting.value ? 'studio.saving' : product.value?.publication === 'published' ? 'studio.saveChanges' : 'studio.saveDraft'))
const layer = ref<'steps' | 'category' | 'advanced' | 'preview' | 'discard' | 'variants' | 'categoryVisibility'>('category')
const layerOpen = ref(false)
const layerId = useId()
const anchor = shallowRef<HTMLElement | null>(null)
const desktop = ref(false)
const categoryName = ref('')
const categoryError = ref('')
const categoryBusy = ref(false)
const keyboard = ref(false)
let context: gsap.Context | undefined
const savedProduct = useState<string | null>("studio-saved-product", () => null)
let allowLeave = false
let settleLeave: ((allow: boolean) => void) | undefined

const missing = computed(() => [
  ...(!identityReady.value ? [{ key:'identity', section:'identity' as const }] : []),
  ...(category.value && !category.value.is_visible ? [{ key:'category', section:'identity' as const }] : []),
  ...(!pricingReady.value ? [{ key:'pricing', section:'pricing' as const }] : []),
  ...(!configuration.ready.value ? [{ key:'variants', section:'variants' as const }] : []),
])
const readyTone = computed(() => archived.value ? 'archived'
  : product.value?.publication === 'published' && !unsaved.value && !missing.value.length ? 'published'
  : missing.value.length ? 'missing'
  : media.message.value || configuration.message.value || notice.value?.error ? 'pending'
  : unsaved.value || !product.value ? 'local' : 'saved')
const optional = computed(() => [
  { section:'photo' as const, value: mediaDirty.value ? 'pending' : media.images.value.length ? 'configured' : 'optional' },
  { section:'availability' as const, value: configuration.availabilityDirty.value ? 'pending'
    : configuration.model.value.stock_quantity != null || configuration.model.value.availability !== 'confirmation'
      || configuration.variants.value.some(item => item.stock_quantity !== null || item.availability !== null) ? 'configured' : 'optional' },
  ...(!configuration.model.value.options.length ? [{ section:'variants' as const, value:'optional' }] : []),
  { section:'details' as const, value: configuration.detailsDirty.value ? 'pending'
    : configuration.model.value.specifications.length || configuration.model.value.highlights.length ? 'configured' : 'optional' },
])
function requirementsMet(item: StudioSection) {
  if (item === 'identity') return identityReady.value && Boolean(category.value?.is_visible)
  if (item === 'pricing') return pricingReady.value
  return item === 'variants' && configuration.model.value.options.length > 0 && configuration.ready.value && !configuration.variantsDirty.value
}
function openFromSheet(item: StudioSection) {
  layerOpen.value = false
  void move(item)
}

async function move(item: StudioSection) {
  if (item === section.value) return
  section.value = item
  await nextTick()
  panel.value?.focus({ preventScroll: true })
  if (import.meta.client && !desktop.value) window.scrollTo(0,0)
}

function openLayer(kind: typeof layer.value, event: MouseEvent) {
  layer.value = kind
  anchor.value = event.currentTarget as HTMLElement
  categoryName.value = ''
  categoryError.value = ''
  layerOpen.value = true
}

function openAdvanced(check = false) {
  if (!advancedTrigger.value || archived.value) return
  advancedDraft.reference = editor.reference
  advancedDraft.slug = editor.slug
  advancedChecked.value = check
  anchor.value = advancedTrigger.value
  layer.value = 'advanced'
  layerOpen.value = true
}

function applyAdvanced() {
  advancedChecked.value = true
  if (missingReference.value || invalidAddress.value) return
  editor.reference = advancedDraft.reference
  if (advancedDraft.slug !== editor.slug) {
    editor.slug = advancedDraft.slug
    manualSlug.value = true
  }
  layerOpen.value = false
}

async function createCategory() {
  if (categoryBusy.value) return
  categoryError.value = ''
  categoryBusy.value = true
  try {
    const result = await $fetch<StudioCategory>('/api/admin/studio-categories', { method: 'POST', body: { name: categoryName.value } })
    categories.value = [...categories.value, result].sort((a,b) => a.name.localeCompare(b.name, 'fr'))
    if (product.value?.publication !== 'published') editor.categoryId = result.id
    layerOpen.value = false
    notice.value = { key: 'categoryCreated', error: false }
    clearNuxtData('admin-inventory')
  } catch (cause) {
    categoryError.value = studioIssue(cause, 'categoryFailed')
  } finally {
    categoryBusy.value = false
  }
}

async function submit(publish = false, confirmed = false) {
  if (submitting.value || media.busy.value || archived.value) return
  if (liveCategoryInvalid.value) {
    notice.value = { key: 'hiddenCategory', error: true }
    await move('identity')
    return
  }
  if (configuration.removed.value.length && !confirmed) {
    publishPending.value = publish
    layer.value = 'variants'
    anchor.value = null
    layerOpen.value = true
    return
  }
  submitting.value = true
  try {
    if (!product.value || dirty.value) {
      if (!await save()) {
        if (!identityReady.value || !pricingReady.value) await move(identityReady.value ? 'pricing' : 'identity')
        if (section.value === 'identity' && editor.name.trim() && editor.categoryId
          && (!studioSlugPattern.test(editor.slug) || (props.id && !editor.reference.trim()))) openAdvanced(true)
        return
      }
    }
    if (!product.value) return
    notice.value = undefined
    if (configuration.dirty.value && !await configuration.persist(product.value)) {
      await move(configurationSection.value)
      return
    }
    if (media.dirty.value && !await media.persist(product.value)) {
      await move('photo')
      return
    }
    if (publish) {
      if (!category.value?.is_visible) {
        layer.value = 'categoryVisibility'
        anchor.value = null
        layerOpen.value = true
        await move('identity')
        return
      }
      if (!configuration.ready.value) {
        configuration.message.value = 'publicationIncomplete'
        await move('variants')
        return
      }
      const result = await $fetch<StudioProduct>('/api/admin/product-publication', {
        method:'POST', body:{ product:product.value.id, version:product.value.updated_at },
      })
      product.value = result
      clearNuxtData('admin-inventory')
    }
    notice.value = { key: publish ? 'published' : 'saved', error: false }
    if (!props.id) {
      allowLeave = true
      savedProduct.value = product.value.id
      await navigateTo('/admin/produits/' + product.value.id + '/modifier', { replace: true })
    }
  } catch (cause) {
    const code = (cause as { data?: { statusMessage?: string } }).data?.statusMessage
    notice.value = { key: code === 'staleProduct' ? 'staleProduct' : code === 'hiddenCategory' ? 'hiddenCategory' : 'publicationFailed', error:true }
  } finally {
    submitting.value = false
  }
}

async function enableCategory() {
  if (!product.value || submitting.value || editor.categoryId !== product.value.category_id) return
  submitting.value = true
  try {
    const id = await $fetch<string>('/api/admin/product-configuration', {
      method:'POST', body:{ product:product.value.id, version:product.value.updated_at, enableCategory:true },
    })
    categories.value = categories.value.map(item => item.id === id ? { ...item, is_visible:true } : item)
    layerOpen.value = false
    notice.value = { key:'categoryEnabled',error:false }
    clearNuxtData('admin-inventory')
  } catch {
    notice.value = { key:'saveFailed',error:true }
    layerOpen.value = false
  } finally { submitting.value = false }
}

function confirmVariants() {
  layerOpen.value = false
  void submit(publishPending.value,true)
}

async function confirmNavigation() {
  if (allowLeave) return true
  if (submitting.value || mediaBusy.value || categoryBusy.value) return false
  if (!unsaved.value) return true
  if (settleLeave) return false
  layer.value = 'discard'
  anchor.value = null
  layerOpen.value = true
  return new Promise<boolean>(resolve => { settleLeave = resolve })
}
onBeforeRouteLeave(confirmNavigation)
onBeforeRouteUpdate((to, from) => to.path === from.path || confirmNavigation())

function finishNavigation(discard: boolean) {
  const resolve = settleLeave
  settleLeave = undefined
  layerOpen.value = false
  resolve?.(discard)
}

watch(layerOpen, open => { if (!open && settleLeave) finishNavigation(false) })
watch(unsaved, changed => {
  if (changed && notice.value?.key === 'saved') notice.value = undefined
})
const beforeUnload = (event: BeforeUnloadEvent) => {
  if (!unsaved.value && !submitting.value) return
  event.preventDefault()
  event.returnValue = ''
}
let viewport: MediaQueryList | undefined
function measure() {
  desktop.value = Boolean(viewport?.matches)
  keyboard.value = !desktop.value && (window.visualViewport?.height ?? window.innerHeight) < window.innerHeight - 140
}

onMounted(() => {
  if (props.id && savedProduct.value === props.id) {
    notice.value = { key: 'saved', error: false }
    savedProduct.value = null
  }
  viewport = window.matchMedia('(min-width: 901px)')
  measure()
  viewport.addEventListener('change', measure)
  window.visualViewport?.addEventListener('resize', measure)
  window.addEventListener('beforeunload', beforeUnload)
  context = $gsap?.context(() => {}, root.value ?? undefined)
})

watch([section, () => editor.promo], ([nextSection], [oldSection]) => {
  if (!context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = nextSection === oldSection ? panel.value?.querySelector('.studio-promo-fields') : panel.value
  if (!target) return
  context.add(() => {
    $gsap.killTweensOf(target)
    $gsap.fromTo(target, { opacity: .72, y: 4 }, { opacity: 1, y: 0, duration: .19, ease: 'power2.out', clearProps: 'opacity,transform' })
  })
}, { flush: 'post' })

watch(index, (next, previous) => {
  if (!context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const bar = root.value?.querySelector('.studio-position span')
  const active = root.value?.querySelector('.studio-steps [aria-current="step"] .studio-step-label')
  context.add(() => {
    if (bar?.getClientRects().length) {
      $gsap.fromTo(bar,{ scaleX:(previous+1)/studioSections.length },{ scaleX:(next+1)/studioSections.length,duration:.22,overwrite:true,clearProps:'transform' })
    }
    if (active?.getClientRects().length) $gsap.fromTo(active,{ x:3 },{ x:0,duration:.18,overwrite:true,clearProps:'transform' })
  })
}, { flush:'post' })

watch(readyTone, () => {
  if (!context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = root.value?.querySelector('.studio-preparation-status')
  if (target?.getClientRects().length) context.add(() => $gsap.fromTo(target,{ opacity:.76 },{ opacity:1,duration:.16,overwrite:true,clearProps:'opacity' }))
}, { flush:'post' })

onUnmounted(() => {
  context?.revert()
  viewport?.removeEventListener('change', measure)
  window.visualViewport?.removeEventListener('resize', measure)
  window.removeEventListener('beforeunload', beforeUnload)
  settleLeave?.(false)
})
</script>

<template>
  <div ref="root" class="product-studio street-objects">
    <header class="studio-pocket">
      <NuxtLink to="/admin/produits" :aria-label="t('studio.back')"><Icon name="ph:arrow-left" /></NuxtLink>
      <h1>{{ id ? editor.name.trim() || title : title }}</h1>
      <button type="button" :aria-label="t('studio.preview')" :disabled="status !== 'success'" @click="openLayer('preview', $event)"><Icon name="ph:eye" /></button>
    </header>
    <div class="studio-heading">
      <div class="studio-heading-copy"><h1><span class="studio-slash" aria-hidden="true">//</span>{{ title }}</h1><p>{{ visibleIdentity }}</p></div>
      <div v-if="status === 'success'" class="studio-heading-actions">
        <button class="workspace-button studio-preview-trigger" type="button" @click="openLayer('preview', $event)"><Icon name="ph:eye" />{{ t('studio.preview') }}</button>
        <button :class="mayPublish ? 'workspace-button' : 'workspace-primary'" type="button" :disabled="locked" @click="submit()">{{ saveLabel }}</button>
        <button v-if="mayPublish" class="workspace-primary" type="button" :disabled="locked" @click="submit(true)"><Icon name="ph:arrow-up-right" />{{ t('config.publish') }}</button>
      </div>
    </div>
    <div v-if="status === 'error'" class="studio-panel studio-load" role="alert">
      <p>{{ t('studio.' + studioIssue(error, 'loadFailed')) }}</p>
      <button class="workspace-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
      <NuxtLink class="workspace-button" to="/admin/produits">{{ t('studio.back') }}</NuxtLink>
    </div>
    <p v-else-if="status !== 'success'" class="studio-panel studio-load" role="status">{{ t('studio.loading') }}</p>
    <template v-else>
      <StreetInlineFeedback v-if="notice || archived" class="studio-feedback" :tone="notice?.error ? 'error' : archived ? 'warning' : 'success'">{{ t('studio.' + (notice?.key ?? 'archived')) }}</StreetInlineFeedback>
      <div class="studio-grid">
        <nav class="studio-steps" :aria-label="t('studio.sectionsLabel')">
          <h2>{{ t('studio.shell.journey') }}</h2>
          <ol>
            <li v-for="(item, position) in studioSections" :key="item">
              <button type="button" :aria-current="section === item ? 'step' : undefined" :aria-label="t('studio.sections.' + item)" @click="move(item)">
                <span class="studio-step-index" aria-hidden="true">{{ stepNumber(position) }}</span>
                <span class="studio-step-label"><strong>{{ t('studio.sections.' + item) }}</strong><small>{{ t('studio.notes.' + item) }}</small></span>
                <Icon v-if="requirementsMet(item)" name="ph:check" class="studio-step-check" :aria-label="t('studio.shell.conditionMet')" />
              </button>
            </li>
          </ol>
        </nav>
        <nav class="studio-mobile-journey" :aria-label="t('studio.sectionsLabel')">
          <div class="studio-mobile-journey-meta">
            <div><span>{{ t('studio.shell.environment') }}</span><strong>{{ stepNumber(index) }} <small>/ {{ stepNumber(studioSections.length - 1) }}</small></strong></div>
            <button type="button" class="workspace-button" aria-haspopup="dialog" :aria-expanded="layerOpen && layer === 'steps'" @click="openLayer('steps',$event)"><Icon name="ph:list-bullets" />{{ t('studio.shell.steps') }}</button>
          </div>
          <strong class="studio-mobile-section-title">{{ sectionLabel(section) }}</strong>
          <div class="studio-position" aria-hidden="true"><span :style="{ '--studio-position':(index+1)/studioSections.length }" /></div>
        </nav>

        <section ref="panel" class="studio-panel studio-editor" tabindex="-1" aria-labelledby="studio-section-title">
          <h2 id="studio-section-title"><span class="studio-slash" aria-hidden="true">//</span>{{ t(section === 'identity' ? 'studio.identityTitle' : 'studio.sections.' + section) }}</h2>
          <fieldset :disabled="submitting || mediaBusy || archived">
            <div v-if="section === 'identity'" class="studio-fields studio-identity">
              <StreetTextInput :model-value="editor.name" appearance="workspace" :label="t('studio.name')" maxlength="200" :placeholder="t('studio.namePlaceholder')"
                :error="attempted && !editor.name.trim() ? t('studio.required') : undefined" @update:model-value="setName" />
              <div class="studio-category">
                <div class="studio-category-row">
                  <StreetSelect v-model="editor.categoryId" appearance="workspace" :label="t('studio.category')" :options="options"
                    :searchable="options.length > 8" :disabled="archived || submitting || !options.length" :placeholder="t(options.length ? 'studio.chooseCategory' : 'studio.noCategories')"
                    :error="attempted && !editor.categoryId ? t('studio.required') : undefined" />
                  <button v-if="product?.publication !== 'published'" class="studio-category-add" type="button"
                    :data-empty="!options.length || undefined" aria-haspopup="dialog" :aria-label="t('studio.createCategory')" :title="t('studio.createCategory')"
                    @click="openLayer('category', $event)"><Icon name="ph:plus" aria-hidden="true" /></button>
                </div>
                <p v-if="!options.length && product?.publication !== 'published'" class="studio-identity-hint">{{ t('studio.categoryFirst') }}</p>
                <p v-else-if="category && !category.is_visible" class="studio-identity-hint">{{ t('config.categoryNotice') }}</p>
              </div>
              <StreetTextarea v-model="editor.description" :label="t('studio.identityDescription')"
                :placeholder="t('studio.descriptionPlaceholder')" maxlength="32000" />
              <button ref="advancedTrigger" class="studio-identity-settings" type="button" aria-haspopup="dialog"
                :aria-expanded="layer === 'advanced' && layerOpen" @click="openAdvanced()">
                <Icon name="ph:sliders-horizontal" class="studio-settings-icon" aria-hidden="true" />
                <span class="studio-settings-copy"><strong>{{ t('studio.advanced') }}</strong><small>{{ t('studio.advancedIntro') }}</small></span>
                <span v-if="customAdvanced" class="studio-settings-custom">{{ t('studio.advancedCustom') }}</span>
                <Icon name="ph:caret-right" aria-hidden="true" />
              </button>
            </div>

            <AdminProductPhotoStudio v-else-if="section === 'photo'" :media="media" :desktop="desktop" :disabled="archived || submitting" @retry="submit()" />
            <div v-else-if="section === 'pricing'" class="studio-fields studio-pricing">
              <p class="studio-section-intro">{{ t('studio.pricingIntro') }}</p>
              <AdminStudioCurrencyInput v-model="editor.price" :label="t('studio.price')" :error="attempted && price === null ? t('studio.priceInvalid') : undefined" />
              <div class="studio-promo">
                <StreetSwitch v-model="editor.promo" compact :label="t('studio.enablePromo')" :hint="t('studio.promoHint')" />
                <div v-if="editor.promo" class="studio-promo-fields">
                  <AdminStudioCurrencyInput v-model="editor.promoPrice" :label="t('studio.promoPrice')" :error="attempted && validPromo === null ? t('studio.promoInvalid') : undefined" />
                  <div v-if="price !== null && price > 0 && validPromo !== null" class="studio-savings">
                    <Icon name="ph:tag" /><span>{{ t('studio.savings') }}</span><StreetPriceDisplay :amount="price - validPromo" />
                    <strong>−{{ studioMoney.format(Math.round((price - validPromo) / price * 1000) / 10) }} %</strong>
                  </div>
                </div>
              </div>
            </div>
            <AdminProductConfigurationFields v-else :config="configuration" :section="section" :base="price" :promo="validPromo" />
          </fieldset>
          <p v-if="unsaved" class="studio-unsaved" role="status"><Icon name="ph:circle-fill" />{{ t('studio.unsaved') }}</p>
        </section>

        <aside class="studio-aside" :aria-label="t('studio.preview')">
          <section class="studio-preview-panel">
            <header class="studio-card-heading">
              <h2>{{ t('studio.preview') }}</h2>
              <button type="button" :aria-label="t('studio.shell.expandPreview')" aria-haspopup="dialog" @click="openLayer('preview',$event)"><Icon name="ph:arrows-out" /></button>
            </header>
            <AdminProductStudioPreview studio :name="editor.name" :category="category?.name" :price="price" :promotion="validPromo" :cover="coverImage" :availability="availability" @photos="move('photo')" />
          </section>
          <AdminStudioPreparation :state="readyTone" :missing="missing" :optional="optional" :archived="archived" @jump="move" />
        </aside>
      </div>
      <footer class="studio-actions" :class="{ 'studio-keyboard': keyboard }">
        <div class="studio-actions-meta">
          <span role="status"><Icon :name="submitting || mediaBusy ? 'ph:clock' : unsaved ? 'ph:dot-outline-fill' : 'ph:check-circle'" aria-hidden="true" />{{ t(submitting || mediaBusy ? 'studio.saving' : unsaved ? 'studio.shell.unsaved' : product ? 'studio.shell.saved' : 'studio.shell.new') }}</span>
          <button v-if="mayPublish && !last" type="button" class="studio-text-action" :disabled="locked" @click="submit(true)">{{ t('studio.shell.publish') }}<Icon name="ph:arrow-up-right" aria-hidden="true" /></button>
        </div>
        <div class="studio-action-row">
          <button v-if="index > 0" type="button" class="studio-action-back" :aria-label="t('studio.previous')" @click="move(studioSections[index-1]!)"><Icon name="ph:arrow-left" /></button>
          <button v-if="(!last || mayPublish) && !archived" class="studio-action-secondary" type="button" :disabled="locked" @click="submit()">{{ mobileSaveLabel }}</button>
          <button v-if="!last" class="studio-action-primary" type="button" @click="move(studioSections[index+1]!)">{{ t('studio.next') }}<Icon name="ph:arrow-right" /></button>
          <button v-else-if="!archived" class="studio-action-primary" type="button" :disabled="locked" @click="submit(mayPublish)">{{ t(mayPublish ? 'studio.shell.publish' : 'studio.shell.save') }}<Icon :name="mayPublish ? 'ph:arrow-up-right' : 'ph:check'" /></button>
          <button v-else class="studio-action-primary" type="button" @click="openLayer('steps',$event)">{{ t('studio.shell.steps') }}</button>
        </div>
      </footer>
    </template>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId" :desktop="false" :above="false"
      :center="desktop" variant="filters" class="studio-layer" :data-studio-layer="layer" @close="layer === 'advanced' && advancedTrigger?.focus({preventScroll:true})"
      :title="t(layer === 'advanced' ? 'studio.advanced' : layer === 'steps' ? 'studio.shell.journey' : layer === 'categoryVisibility' ? 'config.enableCategory' : layer === 'variants' ? 'config.confirmRemovals' : 'studio.' + (layer === 'category' ? 'createCategory' : layer === 'preview' ? 'preview' : 'discardTitle'))">
      <div class="product-studio studio-layer-content street-objects">
        <ol v-if="layer === 'steps'" class="studio-step-sheet">
          <li v-for="(item, position) in studioSections" :key="item">
            <button type="button" :aria-current="item === section ? 'step' : undefined" @click="openFromSheet(item)">
              <span class="studio-step-index" aria-hidden="true">{{ stepNumber(position) }}</span>
              <span>{{ t('studio.sections.' + item) }}</span>
              <Icon v-if="requirementsMet(item)" name="ph:check" :aria-label="t('studio.shell.conditionMet')" />
              <Icon v-else-if="item === section" name="ph:caret-right" aria-hidden="true" />
            </button>
          </li>
        </ol>
        <form v-else-if="layer === 'advanced'" :id="layerId + '-advanced'" class="studio-settings-form" @submit.prevent="applyAdvanced">
          <StreetTextInput v-model="advancedDraft.reference" appearance="workspace" :label="t('studio.internalReference')" maxlength="100"
            :placeholder="id ? undefined : t('studio.referencePlaceholder')" :hint="id ? undefined : t('studio.referenceHint')"
            :error="advancedChecked && missingReference ? t('studio.required') : undefined" />
          <StreetTextInput v-model="advancedDraft.slug" appearance="workspace" :label="t('studio.slug')" :prefix="storefront.products + '/'" maxlength="200"
            :hint="id ? t('studio.slugHint') : t('studio.addressHint')" :error="advancedChecked && invalidAddress ? t('studio.slugInvalid') : undefined" />
        </form>
        <form v-else-if="layer === 'category'" id="studio-category-form" @submit.prevent="createCategory">
          <StreetTextInput v-model="categoryName" appearance="workspace" :label="t('studio.categoryName')" maxlength="150"
            :disabled="categoryBusy" :error="categoryError ? t('studio.' + categoryError) : undefined" required />
          <p>{{ t('studio.categoryHint') }}</p>
        </form>
        <template v-else-if="layer === 'preview'"><AdminProductStudioPreview studio :name="editor.name" :category="category?.name" :price="price" :promotion="validPromo" :cover="coverImage" :availability="availability" @photos="openFromSheet('photo')" /><AdminProductConfigurationOverview :configuration="configurationPreview" :price="price" :promo="validPromo" :photos="media.images.value" />
          <AdminStudioPreparation :state="readyTone" :missing="missing" :optional="optional" :archived="archived" @jump="openFromSheet" />
        </template>
        <p v-else-if="layer === 'variants'">{{ t('config.removalPending',{count:configuration.removed.value.length}) }}</p>
        <p v-else-if="layer === 'categoryVisibility'">{{ t('config.categoryExplanation',{name:category?.name}) }}</p>
        <p v-else>{{ t('studio.discardBody') }}</p>
      </div>
      <template v-if="layer !== 'preview' && layer !== 'steps'" #footer>
        <template v-if="layer === 'advanced'">
          <button class="workspace-button" type="button" @click="layerOpen = false">{{ t('inventory.cancel') }}</button>
          <button class="workspace-button studio-dialog-primary" type="submit" :form="layerId + '-advanced'">{{ t('config.apply') }}</button>
        </template>
        <template v-else-if="layer === 'category'">
          <button class="workspace-button" type="button" :disabled="categoryBusy" @click="layerOpen = false">{{ t('inventory.cancel') }}</button>
          <button class="workspace-button studio-dialog-primary" type="submit" form="studio-category-form" :disabled="categoryBusy">{{ t(categoryBusy ? 'studio.categorySaving' : 'studio.createCategoryConfirm') }}</button>
        </template>
        <template v-else-if="layer === 'variants' || layer === 'categoryVisibility'">
          <button class="workspace-button" type="button" @click="layerOpen = false">{{ t('inventory.cancel') }}</button>
          <button v-if="layer === 'variants'" class="workspace-button studio-dialog-primary" type="button" @click="confirmVariants">{{ t('inventory.confirm') }}</button>
          <button v-else class="workspace-button studio-dialog-primary" type="button" :disabled="submitting" @click="enableCategory">{{ t('config.enableCategory') }}</button>
        </template>
        <template v-else-if="layer === 'discard'">
          <button class="workspace-button" type="button" @click="finishNavigation(true)">{{ t('studio.discard') }}</button>
          <button class="workspace-primary" type="button" @click="finishNavigation(false)">{{ t('studio.keepEditing') }}</button>
        </template>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>
