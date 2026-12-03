<script setup lang="ts">
import type { gsap } from 'gsap'
import { studioMoney, studioSections, studioSlugPattern, type StudioCategory, type StudioSection } from '~~/shared/product-studio'

const props = defineProps<{ id?: string }>()
const { t, product, categories, editor, dirty, attempted, manualSlug, notice, price, validPromo, identityReady, pricingReady, status, error, refresh, setName, save } = useProductStudio(props.id)
const media = useProductMedia(product)
const { coverImage, dirty: mediaDirty, busy: mediaBusy } = media
const submitting = ref(false)
const unsaved = computed(() => dirty.value || mediaDirty.value)
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const panel = useTemplateRef<HTMLElement>('panel')
const section = ref<StudioSection>('identity')
const index = computed(() => studioSections.indexOf(section.value))
const advancedOpen = ref(false)
const archived = computed(() => product.value?.publication === 'archived')
const category = computed(() => categories.value.find(item => item.id === editor.categoryId))
const liveCategoryInvalid = computed(() => product.value?.publication === 'published' && !category.value?.is_visible)
const options = computed(() => categories.value.map(item => ({
  value: item.id, label: item.name,
  description: item.is_visible ? undefined : t('studio.hidden'),
  disabled: product.value?.publication === 'published' && !item.is_visible,
})))
const title = computed(() => t(props.id ? 'studio.editTitle' : 'studio.newTitle'))
const saveLabel = computed(() => t(submitting.value ? 'studio.saving' : product.value?.publication === 'published' ? 'studio.saveChanges' : 'studio.saveDraft'))
const layer = ref<'category' | 'preview' | 'discard'>('category')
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

const readiness = computed(() => [
  identityReady.value && !liveCategoryInvalid.value ? 'complete' : 'missing',
  mediaDirty.value ? 'pending' : product.value?.product_images.length ? 'complete' : 'missing',
  pricingReady.value ? 'complete' : 'missing',
  product.value?.product_options.length || product.value?.product_variants.length ? 'configured' : 'optional',
  product.value?.stock_quantity != null || (product.value && product.value.availability !== 'confirmation') ? 'configured' : 'optional',
  product.value?.product_specifications.length || product.value?.product_highlights.length || product.value?.care_instructions?.length ? 'configured' : 'optional',
])

function available(item: StudioSection) {
  return item === 'identity' || item === 'photo' || item === 'pricing'
}

async function move(item: StudioSection) {
  if (!available(item) || item === section.value) return
  section.value = item
  await nextTick()
  panel.value?.focus({ preventScroll: true })
}

function openLayer(kind: typeof layer.value, event: MouseEvent) {
  layer.value = kind
  anchor.value = event.currentTarget as HTMLElement
  categoryName.value = ''
  categoryError.value = ''
  layerOpen.value = true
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

async function submit() {
  if (submitting.value || media.busy.value || archived.value) return
  if (liveCategoryInvalid.value) {
    notice.value = { key: 'hiddenCategory', error: true }
    await move('identity')
    return
  }
  submitting.value = true
  try {
    if (!studioSlugPattern.test(editor.slug) || (props.id && !editor.reference.trim())) advancedOpen.value = true
    if (!product.value || dirty.value) {
      const id = await save()
      if (!id) {
        if (!identityReady.value || !pricingReady.value) await move(identityReady.value ? 'pricing' : 'identity')
        return
      }
    }
    const saved = product.value
    if (!saved) return
    if (media.dirty.value) {
      notice.value = undefined
      if (!await media.persist(saved)) {
        await move('photo')
        return
      }
    }
    notice.value = { key: 'saved', error: false }
    if (!props.id) {
      allowLeave = true
      savedProduct.value = saved.id
      await navigateTo('/admin/produits/' + saved.id + '/modifier', { replace: true })
    }
  } finally {
    submitting.value = false
  }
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
      <h1>{{ title }}</h1>
      <button type="button" :aria-label="t('studio.preview')" :disabled="status !== 'success'" @click="openLayer('preview', $event)"><Icon name="ph:eye" /></button>
    </header>
    <div class="studio-heading">
      <div><h1><span class="studio-slash" aria-hidden="true">//</span>{{ title }}</h1><p>{{ t(id ? 'studio.editIntro' : 'studio.newIntro') }}</p></div>
      <div v-if="status === 'success'" class="studio-heading-actions">
        <button class="workspace-button studio-preview-trigger" type="button" @click="openLayer('preview', $event)"><Icon name="ph:eye" />{{ t('studio.preview') }}</button>
        <button class="workspace-primary" type="button" :disabled="submitting || mediaBusy || archived" @click="submit"><Icon name="ph:floppy-disk" />{{ saveLabel }}</button>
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
        <nav class="studio-steps studio-panel" :aria-label="t('studio.sectionsLabel')">
          <strong class="studio-pocket-index"><span>{{ String(index + 1).padStart(2,'0') }}</span> / 06 — {{ t('studio.sections.' + section) }}</strong>
          <ol>
            <li v-for="(item, position) in studioSections" :key="item">
              <button type="button" :aria-label="t('studio.sections.' + item)" :aria-current="section === item ? 'step' : undefined" :disabled="!available(item)" @click="move(item)">
                <span class="studio-step-index">{{ String(position + 1).padStart(2,'0') }}</span>
                <span class="studio-step-label"><strong>{{ t('studio.sections.' + item) }}</strong><small>{{ t('studio.notes.' + item) }}</small></span>
              </button>
            </li>
          </ol>
        </nav>

        <section ref="panel" class="studio-panel studio-editor" tabindex="-1" aria-labelledby="studio-section-title">
          <h2 id="studio-section-title"><span class="studio-slash" aria-hidden="true">//</span>{{ t(section === 'identity' ? 'studio.identityTitle' : 'studio.sections.' + section) }}</h2>
          <fieldset :disabled="submitting || mediaBusy || archived">
            <div v-if="section === 'identity'" class="studio-fields">
              <StreetTextInput :model-value="editor.name" appearance="workspace" :label="t('studio.name')" maxlength="200" :placeholder="t('studio.namePlaceholder')"
                :error="attempted && !editor.name.trim() ? t('studio.required') : undefined" @update:model-value="setName" />
              <div class="studio-field-pair">
                <div>
                  <StreetSelect v-model="editor.categoryId" appearance="workspace" :label="t('studio.category')" :options="options"
                    :searchable="options.length > 8" :disabled="archived || submitting" :placeholder="t(options.length ? 'studio.chooseCategory' : 'studio.noCategories')"
                    :error="attempted && !editor.categoryId ? t('studio.required') : undefined" />
                  <button v-if="product?.publication !== 'published'" class="studio-inline" type="button" @click="openLayer('category', $event)"><Icon name="ph:plus" />{{ t('studio.createCategory') }}</button>
                </div>
              </div>
              <StreetTextarea v-model="editor.description" :label="t('studio.description')"
                :placeholder="t('studio.descriptionPlaceholder')" maxlength="32000" />
              <details class="studio-advanced" :open="advancedOpen" @toggle="advancedOpen = ($event.currentTarget as HTMLDetailsElement).open">
                <summary><Icon name="ph:caret-right" aria-hidden="true" />{{ t('studio.advanced') }}</summary>
                <StreetTextInput v-model="editor.reference" appearance="workspace" :label="t('studio.reference')" maxlength="100"
                  :hint="id ? undefined : t('studio.referenceHint')" :error="attempted && id && !editor.reference.trim() ? t('studio.required') : undefined" />
                <StreetTextInput v-model="editor.slug" appearance="workspace" icon="ph:link" :label="t('studio.slug')" maxlength="200"
                  :hint="id ? t('studio.slugHint') : undefined" :error="attempted && !studioSlugPattern.test(editor.slug) ? t('studio.slugInvalid') : undefined"
                  @update:model-value="manualSlug = true" />
              </details>
            </div>

            <AdminProductPhotoStudio v-else-if="section === 'photo'" :media="media" :desktop="desktop" :disabled="archived || submitting" @retry="submit" />
            <div v-else class="studio-fields studio-pricing">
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
          </fieldset>
          <p v-if="unsaved" class="studio-unsaved" role="status"><Icon name="ph:circle-fill" />{{ t('studio.unsaved') }}</p>
        </section>

        <aside class="studio-aside" :aria-label="t('studio.preview')">
          <section class="studio-panel">
            <h2><span class="studio-slash" aria-hidden="true">//</span>{{ t('studio.preview') }}</h2>
            <AdminProductStudioPreview :name="editor.name" :category="category?.name" :price="price" :promotion="validPromo" :cover="coverImage" />
          </section>
          <section class="studio-panel">
            <h2><span class="studio-slash" aria-hidden="true">//</span>{{ t('studio.readiness') }}</h2>
            <ul class="studio-readiness">
              <li v-for="(item, position) in studioSections" :key="item" :data-state="readiness[position]">
                <Icon :name="readiness[position] === 'complete' ? 'ph:check-circle-fill' : 'ph:circle'" aria-hidden="true" />
                <button v-if="available(item)" type="button" @click="move(item)">{{ t('studio.sections.' + item) }}</button>
                <span v-else>{{ t('studio.sections.' + item) }}</span>
                <small>{{ t('studio.states.' + readiness[position]) }}</small>
              </li>
            </ul>
          </section>
        </aside>
      </div>
      <footer class="studio-actions" :class="{ 'studio-keyboard': keyboard }">
        <button v-if="section !== 'pricing'" class="workspace-button" type="button" @click="move(section === 'identity' ? 'photo' : 'pricing')">{{ t('studio.next') }}<Icon name="ph:arrow-right" /></button>
        <button v-else class="workspace-button" type="button" @click="move('photo')"><Icon name="ph:arrow-left" />{{ t('studio.previous') }}</button>
        <button class="workspace-primary" type="button" :disabled="submitting || mediaBusy || archived" @click="submit">{{ saveLabel }}</button>
      </footer>
    </template>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId" :desktop="false" :above="false"
      :center="desktop" variant="filters" class="studio-layer" :data-studio-layer="layer" :title="t('studio.' + (layer === 'category' ? 'createCategory' : layer === 'preview' ? 'preview' : 'discardTitle'))">
      <div class="product-studio studio-layer-content street-objects">
        <form v-if="layer === 'category'" id="studio-category-form" @submit.prevent="createCategory">
          <StreetTextInput v-model="categoryName" appearance="workspace" :label="t('studio.categoryName')" maxlength="150"
            :disabled="categoryBusy" :error="categoryError ? t('studio.' + categoryError) : undefined" required />
          <p>{{ t('studio.categoryHint') }}</p>
        </form>
        <AdminProductStudioPreview v-else-if="layer === 'preview'" :name="editor.name" :category="category?.name" :price="price" :promotion="validPromo" :cover="coverImage" />
        <p v-else>{{ t('studio.discardBody') }}</p>
      </div>
      <template v-if="layer !== 'preview'" #footer>
        <template v-if="layer === 'category'">
          <button class="workspace-button" type="button" :disabled="categoryBusy" @click="layerOpen = false">{{ t('inventory.cancel') }}</button>
          <button class="workspace-button studio-dialog-primary" type="submit" form="studio-category-form" :disabled="categoryBusy">{{ t(categoryBusy ? 'studio.categorySaving' : 'studio.createCategoryConfirm') }}</button>
        </template>
        <template v-else-if="layer === 'discard'">
          <button class="workspace-button" type="button" @click="finishNavigation(true)">{{ t('studio.discard') }}</button>
          <button class="workspace-primary" type="button" @click="finishNavigation(false)">{{ t('studio.keepEditing') }}</button>
        </template>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/product-studio.css"></style>
