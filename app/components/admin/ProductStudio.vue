<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'
import { configuredAvailability } from '~~/shared/product-configuration'
import { validProductReference } from '~~/shared/product-reference'
import { studioMoney, studioSections, studioSlugPattern, type StudioCategory, type StudioSection } from '~~/shared/product-studio'

const props = defineProps<{ id?: string }>()
const { t, product, categories, editor, dirty, attempted, manualSlug, notice, price, validPromo, identityReady, pricingReady, ready, categoriesPending, loadIssue, refresh, setName, save } = useProductStudio(props.id)
const media = useProductMedia(product)
const configuration = useStudioConfiguration(product)
const configurationPreview = computed(() => ({ ...configuration.model.value, variants:configuration.variants.value }))
const publishPending = ref(false)
const configurationRetry = ref<boolean | null>(null)
const { coverImage, dirty: mediaDirty, busy: mediaBusy } = media
const submitting = ref(false)
const unsaved = computed(() => dirty.value || mediaDirty.value || configuration.dirty.value)
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const panel = useTemplateRef<HTMLElement>('panel')
const section = ref<StudioSection>('identity')
const configurationSection = computed<StudioSection>(() => ['variants','availability','details'].includes(section.value) ? section.value : 'variants')
const sectionIcons = {
  identity: 'solar:pen-linear',
  photo: 'solar:gallery-linear',
  pricing: 'solar:tag-linear',
  variants: 'solar:widget-2-linear',
  availability: 'solar:box-minimalistic-linear',
  details: 'solar:document-text-linear',
} satisfies Record<StudioSection, string>
const activeSectionIcons = {
  identity: 'solar:pen-bold-duotone', photo: 'solar:gallery-bold-duotone', pricing: 'solar:tag-bold-duotone',
  variants: 'solar:widget-2-bold-duotone', availability: 'solar:box-minimalistic-bold-duotone', details: 'solar:document-text-bold-duotone',
} satisfies Record<StudioSection, string>
const advancedTrigger = useTemplateRef<HTMLButtonElement>('advancedTrigger')
const advancedDraft = reactive({ reference: '', slug: '' })
const advancedChecked = ref(false)
const invalidReference = computed(() => {
  const candidate = advancedDraft.reference.trim()
  return Boolean(candidate && candidate !== product.value?.reference && !validProductReference(candidate))
})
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
const locked = computed(() => !ready.value || categoriesPending.value || Boolean(loadIssue.value) || submitting.value || mediaBusy.value || archived.value)
const categoryPlaceholder = computed(() => categoriesPending.value ? 'studio.native.categoriesLoading'
  : loadIssue.value ? 'studio.native.categoriesUnavailable'
  : options.value.length ? 'studio.chooseCategory' : 'studio.noCategories')
const discount = computed(() => price.value && validPromo.value !== null ? (price.value - validPromo.value) / price.value * 100 : null)
const availability = computed(() => configuredAvailability(configurationPreview.value))
const sectionLabel = (item: StudioSection) => t('studio.native.sections.' + item)
const heading = computed(() => props.id ? editor.name.trim() || title.value : title.value)
const state = computed(() => product.value?.publication ?? 'draft')
const stateLabel = computed(() => !product.value ? 'new' : liveCategoryInvalid.value ? 'hidden' : state.value)
const visibleNotice = computed(() => notice.value?.key !== 'invalidFields'
  || (section.value === 'identity' && !identityReady.value) || (section.value === 'pricing' && !pricingReady.value)
  ? notice.value : undefined)
const activeOptions = computed(() => configuration.model.value.options.map(option => ({
  id: option.id,
  name: option.name.trim(),
  values: option.values.map(value => value.label.trim()).filter(Boolean),
})).filter(option => option.name && option.values.length))
const hasFailure = computed(() => Boolean((notice.value?.error && notice.value.key !== 'invalidFields') || configuration.message.value))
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
const savedProduct = useState<{ id: string; published: boolean } | null>('studio-saved-product', () => null)
let allowLeave = false
let settleLeave: ((allow: boolean) => void) | undefined

const missing = computed(() => [
  ...(!identityReady.value ? [{ key:'identity', section:'identity' as const }] : []),
  ...(category.value && !category.value.is_visible ? [{ key:'category', section:'identity' as const }] : []),
  ...(!pricingReady.value ? [{ key:'pricing', section:'pricing' as const }] : []),
  ...(!configuration.ready.value ? [{ key:'variants', section:'variants' as const }] : []),
])
const readyTone = computed(() => archived.value ? 'archived'
  : mediaBusy.value ? 'mediaPending'
  : submitting.value ? 'pending'
  : media.message.value || media.images.value.some(item => item.status === 'failed') ? 'mediaFailed'
  : hasFailure.value ? 'failed'
  : missing.value.length ? 'missing'
  : state.value === 'published' ? unsaved.value ? 'publishedDirty' : 'published'
  : !product.value || unsaved.value ? 'local' : 'saved')

function openFromSheet(item: StudioSection) {
  layerOpen.value = false
  void move(item)
}

async function move(item: StudioSection) {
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
  if (invalidReference.value || invalidAddress.value) return
  editor.reference = advancedDraft.reference.trim() || product.value?.reference || ''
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
  if (locked.value) return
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
  configurationRetry.value = null
  try {
    if (!product.value || dirty.value) {
      if (!await save()) {
        if (!identityReady.value || !pricingReady.value) await move(identityReady.value ? 'pricing' : 'identity')
        if (section.value === 'identity' && editor.name.trim() && editor.categoryId
          && !studioSlugPattern.test(editor.slug)) openAdvanced(true)
        return
      }
    }
    if (!product.value) return
    notice.value = undefined
    if (configuration.dirty.value && !await configuration.persist(product.value)) {
      configurationRetry.value = publish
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
      savedProduct.value = { id: product.value.id, published: publish }
      await navigateTo('/admin/produits/' + product.value.id + '/modifier', { replace: true })
    }
  } catch (cause) {
    const code = (cause as { data?: { statusMessage?: string } }).data?.statusMessage
    if (code === 'publicationIncomplete') {
      configuration.message.value = 'publicationIncomplete'
      await move('variants')
      return
    }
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
watch([identityReady, pricingReady], ([identity, pricing]) => {
  if (identity && pricing && notice.value?.key === 'invalidFields') notice.value = undefined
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
  if (props.id && savedProduct.value?.id === props.id) {
    notice.value = { key: savedProduct.value.published ? 'published' : 'saved', error: false }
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
  const target = nextSection === oldSection ? panel.value?.querySelector('.studio-promo-price') : panel.value?.querySelector('fieldset')
  if (!target) return
  context.add(() => {
    $gsap.killTweensOf(target)
    $gsap.fromTo(target, { opacity: .72, y: 4 }, { opacity: 1, y: 0, duration: .19, ease: 'power2.out', clearProps: 'opacity,transform' })
    if (nextSection !== oldSection) {
      const icon = root.value?.querySelector('.studio-tabs [aria-current] .iconify, .studio-section-picker > .iconify:first-child')
      if (icon) $gsap.fromTo(icon, { opacity: .65 }, { opacity: 1, duration: .2, overwrite: true, clearProps: 'opacity' })
    }
  })
}, { flush: 'post' })

watch([readyTone, notice], () => {
  if (!context || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const targets = root.value?.querySelectorAll('.studio-preparation-status, .studio-feedback')
  if (targets?.length) context.add(() => $gsap.fromTo(targets, { opacity: .78 }, { opacity: 1, duration: .16, overwrite: true, clearProps: 'opacity' }))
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
  <div ref="root" class="product-studio studio-native">
    <header class="studio-heading">
      <NuxtLink class="studio-plain-icon" to="/admin/produits" :aria-label="t('studio.back')" :title="t('studio.back')"><Icon name="solar:alt-arrow-left-linear" aria-hidden="true" /></NuxtLink>
      <div class="studio-heading-copy">
        <h1>{{ heading }}</h1>
        <span v-if="ready" class="studio-state" :data-state="stateLabel">{{ t('studio.native.states.' + stateLabel) }}</span>
      </div>
      <div v-if="ready" class="studio-heading-actions">
        <button class="studio-plain-icon studio-preview-trigger" type="button" :aria-label="t('studio.preview')" :title="t('studio.preview')" aria-haspopup="dialog" @click="openLayer('preview', $event)"><Icon name="solar:eye-linear" aria-hidden="true" /></button>
        <button v-if="!archived" class="studio-button" :class="{ 'studio-button-primary': !mayPublish }" type="button" :disabled="locked" @click="submit()">{{ saveLabel }}</button>
        <button v-if="mayPublish" class="studio-button studio-button-primary" type="button" :disabled="locked" @click="submit(true)">{{ t('studio.native.publish') }}</button>
      </div>
    </header>

    <section v-if="!ready" class="studio-panel studio-load" :role="loadIssue ? 'alert' : 'status'">
      <template v-if="loadIssue">
        <Icon name="solar:danger-circle-bold-duotone" class="studio-load-warning" aria-hidden="true" />
        <h2>{{ t('studio.' + loadIssue) }}</h2>
        <button v-if="loadIssue === 'loadFailed'" class="studio-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
        <NuxtLink v-else class="studio-button" to="/admin/produits">{{ t('studio.back') }}</NuxtLink>
      </template>
      <template v-else>
        <span class="studio-loader" aria-hidden="true" />
        <h2>{{ t('studio.native.productLoading') }}</h2>
        <p>{{ t('studio.native.productLoadingDetail') }}</p>
      </template>
    </section>

    <template v-else>
      <nav class="studio-tabs" :aria-label="t('studio.sectionsLabel')">
        <button v-for="item in studioSections" :key="item" type="button" aria-controls="studio-editing-panel" :aria-current="section === item ? 'true' : undefined" @click="move(item)">
          <Icon :name="section === item ? activeSectionIcons[item] : sectionIcons[item]" aria-hidden="true" />{{ sectionLabel(item) }}
        </button>
      </nav>
      <button class="studio-section-picker" type="button" aria-haspopup="dialog" :aria-expanded="layerOpen && layer === 'steps'" @click="openLayer('steps',$event)">
        <Icon :name="activeSectionIcons[section]" aria-hidden="true" />
        <span>{{ sectionLabel(section) }}</span>
        <Icon name="solar:alt-arrow-down-linear" aria-hidden="true" />
      </button>
      <div v-if="visibleNotice || archived" class="studio-feedback" :data-error="visibleNotice?.error || undefined" :role="visibleNotice?.error ? 'alert' : 'status'">
        <Icon :name="visibleNotice?.error ? 'solar:danger-circle-bold-duotone' : archived ? 'solar:info-circle-linear' : 'solar:check-circle-bold-duotone'" aria-hidden="true" />
        <span>{{ t('studio.' + (visibleNotice?.key ?? 'archived')) }}</span>
      </div>
      <div class="studio-grid">
        <section id="studio-editing-panel" ref="panel" class="studio-panel studio-editor" tabindex="-1" aria-labelledby="studio-section-title">
          <header class="studio-section-heading">
            <h2 id="studio-section-title">{{ sectionLabel(section) }}</h2>
            <p v-if="section !== 'pricing'">{{ t('studio.native.intros.' + section) }}</p>
          </header>
          <fieldset :disabled="submitting || mediaBusy || archived" :aria-busy="submitting || mediaBusy">
            <div v-if="section === 'identity'" class="studio-fields studio-identity">
              <StreetTextInput :model-value="editor.name" appearance="workspace" :label="t('studio.name')" maxlength="200" :placeholder="t('studio.namePlaceholder')"
                :error="attempted && !editor.name.trim() ? t('studio.required') : undefined" @update:model-value="setName" />
              <div class="studio-category" :aria-busy="categoriesPending || categoryBusy">
                <div class="studio-category-row">
                  <StreetSelect v-model="editor.categoryId" appearance="native" :label="t('studio.category')" :options="options"
                    :searchable="options.length > 8" :disabled="categoriesPending || Boolean(loadIssue) || !options.length" :placeholder="t(categoryPlaceholder)"
                    :error="attempted && !editor.categoryId && !categoriesPending && !loadIssue ? t('studio.required') : undefined" />
                  <button v-if="product?.publication !== 'published'" class="studio-category-add" type="button"
                    :disabled="categoriesPending || Boolean(loadIssue)" aria-haspopup="dialog" :aria-label="t('studio.createCategory')" :title="t('studio.createCategory')"
                    @click="openLayer('category', $event)"><Icon name="solar:add-square-linear" aria-hidden="true" /></button>
                </div>
                <span v-if="categoriesPending" class="sr-only" role="status">{{ t('studio.native.categoriesLoading') }}</span>
                <div v-else-if="loadIssue" class="studio-category-error">
                  <p role="alert">{{ t(loadIssue === 'loadDenied' ? 'studio.loadDenied' : 'studio.native.categoriesError') }}</p>
                  <button class="studio-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
                </div>
                <p v-else-if="!options.length && product?.publication !== 'published'" class="studio-identity-hint">{{ t('studio.categoryFirst') }}</p>
                <p v-else-if="category && !category.is_visible" class="studio-identity-hint">{{ t('config.categoryNotice') }}</p>
              </div>
              <StreetTextarea v-model="editor.description" :label="t('studio.identityDescription')"
                :placeholder="t('studio.descriptionPlaceholder')" maxlength="32000" />
              <button ref="advancedTrigger" class="studio-identity-settings" type="button" :aria-haspopup="desktop ? undefined : 'dialog'" :aria-controls="layerId"
                :aria-expanded="layer === 'advanced' && layerOpen" @click="openAdvanced()">
                <Icon name="solar:settings-linear" class="studio-settings-icon" aria-hidden="true" />
                <span class="studio-settings-copy"><strong>{{ t('studio.advanced') }}</strong><small>{{ product?.reference ? t('publicCatalog.reference', { reference: product.reference }) : t('studio.advancedIntro') }}</small></span>
                <span v-if="customAdvanced" class="studio-settings-custom">{{ t('studio.advancedCustom') }}</span>
                <Icon name="solar:alt-arrow-right-linear" aria-hidden="true" />
              </button>
            </div>

            <AdminProductPhotoStudio v-else-if="section === 'photo'" :media="media" :desktop="desktop" :disabled="archived || submitting" @retry="submit()" />
            <div v-else-if="section === 'pricing'" class="studio-fields studio-pricing">
              <p class="studio-section-intro">{{ t('studio.pricingIntro') }}</p>
              <div class="studio-promo-fields">
                <div class="studio-base-price studio-field-money"><AdminStudioCurrencyInput v-model="editor.price" :label="t('studio.price')" :error="attempted && price === null ? t('studio.priceInvalid') : undefined" /></div>
                <div class="studio-promo-setting studio-setting-row">
                  <StreetSwitch v-model="editor.promo" compact :disabled="submitting || mediaBusy || archived" :label="t('studio.enablePromo')" :hint="t('studio.promoHint')" />
                </div>
                <div v-if="editor.promo" class="studio-promo-price studio-field-money"><AdminStudioCurrencyInput v-model="editor.promoPrice" :label="t('studio.promoPrice')" :error="attempted && validPromo === null ? t('studio.promoInvalid') : undefined" /></div>
              </div>
              <div v-if="price !== null" class="studio-savings">
                <span>{{ t('studio.native.effectivePrice') }}</span>
                <div class="studio-effective-prices">
                  <StreetPriceDisplay :amount="validPromo ?? price" />
                  <del v-if="validPromo !== null"><span class="sr-only">{{ t('studio.native.originalPrice') }}</span><StreetPriceDisplay :amount="price" /></del>
                </div>
                <strong v-if="discount !== null">−{{ studioMoney.format(Math.round(discount * 10) / 10) }} %</strong>
              </div>
            </div>
            <AdminProductConfigurationFields v-else :config="configuration" :section="section" :base="price" :promo="validPromo"
              :retryable="configurationRetry !== null" @retry="submit(configurationRetry ?? false)" />
          </fieldset>
        </section>

        <aside class="studio-aside" :aria-label="t('studio.native.context')">
          <section class="studio-panel studio-preview-panel">
            <header class="studio-card-heading">
              <h2>{{ t('studio.preview') }}</h2>
              <button class="studio-plain-icon" type="button" :aria-label="t('studio.shell.expandPreview')" aria-haspopup="dialog" @click="openLayer('preview',$event)"><Icon name="solar:maximize-square-linear" aria-hidden="true" /></button>
            </header>
            <AdminProductStudioPreview studio :name="editor.name" :category="category?.name" :price="price" :promotion="validPromo"
              :cover="coverImage" :availability="availability" :options="activeOptions" @photos="move('photo')" />
          </section>
          <AdminStudioPreparation :state="readyTone" :missing="missing" @jump="move" />
        </aside>
      </div>
      <footer v-if="!archived" class="studio-actions" :class="{ 'studio-keyboard': keyboard }">
        <p role="status">{{ t('studio.native.readiness.' + readyTone) }}</p>
        <div>
          <button class="studio-button" :class="{ 'studio-button-primary': !mayPublish }" type="button" :disabled="locked" @click="submit()">
            {{ t(submitting ? 'studio.saving' : mayPublish ? 'studio.native.saveDraft' : 'studio.native.save') }}
          </button>
          <button v-if="mayPublish" class="studio-button studio-button-primary" type="button" :disabled="locked" @click="submit(true)">{{ t('studio.native.publish') }}</button>
        </div>
      </footer>
    </template>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId" :desktop="desktop && layer === 'advanced'" :above="false"
      :center="desktop" variant="filters" appearance="shell" class="studio-layer workspace-shell-layer" :data-studio-layer="layer"
      @close="layer === 'advanced' && advancedTrigger?.focus({preventScroll:true})"
      :title="t(layer === 'advanced' ? 'studio.advanced' : layer === 'steps' ? 'studio.sectionsLabel' : layer === 'categoryVisibility' ? 'config.enableCategory' : layer === 'variants' ? 'config.confirmRemovals' : 'studio.' + (layer === 'category' ? 'createCategory' : layer === 'preview' ? 'preview' : 'discardTitle'))">
      <div class="studio-native studio-layer-content">
        <ul v-if="layer === 'steps'" class="studio-step-sheet">
          <li v-for="item in studioSections" :key="item">
            <button type="button" :aria-current="item === section ? 'true' : undefined" @click="openFromSheet(item)">
              <Icon :name="item === section ? activeSectionIcons[item] : sectionIcons[item]" aria-hidden="true" /><span>{{ sectionLabel(item) }}</span>
              <Icon v-if="item === section" name="solar:check-circle-bold-duotone" aria-hidden="true" />
            </button>
          </li>
        </ul>
        <form v-else-if="layer === 'advanced'" :id="layerId + '-advanced'" class="studio-settings-form" @submit.prevent="applyAdvanced">
          <div class="studio-field-reference"><StreetTextInput v-model="advancedDraft.reference" appearance="workspace" :label="t('studio.internalReference')" maxlength="100"
            :placeholder="product?.reference ? undefined : t('studio.referencePlaceholder')" :hint="product?.reference ? undefined : t('studio.referenceHint')"
            :error="advancedChecked && invalidReference ? t('studio.invalidReference') : undefined" /></div>
          <StreetTextInput v-model="advancedDraft.slug" appearance="workspace" :label="t('studio.slug')" :prefix="storefront.products + '/'" maxlength="200"
            :hint="id ? t('studio.slugHint') : t('studio.addressHint')" :error="advancedChecked && invalidAddress ? t('studio.slugInvalid') : undefined" />
        </form>
        <form v-else-if="layer === 'category'" id="studio-category-form" @submit.prevent="createCategory">
          <StreetTextInput v-model="categoryName" appearance="workspace" :label="t('studio.categoryName')" maxlength="150"
            :disabled="categoryBusy" :error="categoryError ? t('studio.' + categoryError) : undefined" required />
          <p>{{ t('studio.categoryHint') }}</p>
        </form>
        <template v-else-if="layer === 'preview'">
          <AdminProductStudioPreview studio :name="editor.name" :category="category?.name" :price="price" :promotion="validPromo"
            :cover="coverImage" :availability="availability" :options="activeOptions" @photos="openFromSheet('photo')" />
          <AdminStudioPreparation :state="readyTone" :missing="missing" @jump="openFromSheet" />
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
          <button class="workspace-button studio-dialog-primary" type="button" @click="finishNavigation(false)">{{ t('studio.keepEditing') }}</button>
        </template>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>
