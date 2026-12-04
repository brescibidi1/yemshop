<script setup lang="ts">
import type { gsap } from 'gsap'
import { inventoryActions, inventoryCan, inventoryId, type InventoryAction } from '~~/shared/admin-inventory'
import { configuredAvailability, configuredPrice, variantLabel, type ProductVariant } from '~~/shared/product-configuration'
import { studioImageUrl } from '~~/shared/product-media'
import { readStudioConfiguration, studioMoney, type StudioData } from '~~/shared/product-studio'
import { validPrice } from '~/utils/shopPricing'

definePageMeta({ layout: 'workspace', middleware: 'admin', key: route => route.path })
const { t } = useI18n()
const id = String(useRoute().params.id)
const { data, status, error: loadError, refresh } = useAsyncData('studio-detail:' + id, (_, { signal }) =>
  $fetch<StudioData>('/api/admin/product-studio', { query: { id }, signal }), { server: false, getCachedData: () => undefined })
const product = computed(() => data.value?.product)
const configuration = computed(() => product.value ? readStudioConfiguration(product.value) : null)
const category = computed(() => data.value?.categories.find(item => item.id === product.value?.category_id))
const reference = computed(() => {
  const value = product.value?.reference?.trim()
  return value && !inventoryId.test(value) ? value : ''
})
const editTo = computed(() => product.value && product.value.publication !== 'archived' ? '/admin/produits/' + id + '/modifier' : undefined)
const previewAvailability = computed(() => configuration.value ? configuredAvailability(configuration.value) : 'confirmation')
const gallery = computed(() => [...(product.value?.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)
  .map(item => ({ id: item.id, url: studioImageUrl(item, id), name: item.alt_text, cover: item.is_primary })).filter(item => item.url))
const cover = computed(() => gallery.value.find(item => item.cover) ?? gallery.value[0])
const dateFormatter = new Intl.DateTimeFormat('fr-BJ', { dateStyle: 'medium', timeZone: 'Africa/Porto-Novo' })
const modified = computed(() => {
  const time = product.value?.updated_at
  return time && Number.isFinite(Date.parse(time)) ? { time, label: dateFormatter.format(new Date(time)) } : undefined
})
const description = computed(() => product.value?.description?.filter(part => part.trim()) ?? [])
const care = computed(() => product.value?.care_instructions?.filter(part => part.trim()) ?? [])
const previewOptions = computed(() => configuration.value?.options.filter(option => option.values.length)
  .map(option => ({ id: option.id, name: option.name, values: option.values.map(value => value.label) })))
const canShow = computed(() => Boolean(product.value && configuration.value && status.value !== 'error'))

function priceFor(variant?: ProductVariant) {
  const { regular, promo } = product.value
    ? configuredPrice(product.value.regular_price_xof, product.value.promotional_price_xof, variant)
    : { regular: 0, promo: null }
  const sale = promo !== null && validPrice(promo) && promo < regular
  return { effective: sale ? promo : regular, original: sale ? regular : null }
}
const variants = computed(() => configuration.value?.variants.map(variant => ({
  id: variant.id,
  title: variantLabel(configuration.value!.options, variant),
  reference: variant.reference && !inventoryId.test(variant.reference) ? variant.reference : null,
  availability: configuredAvailability(configuration.value!, variant),
  active: variant.is_active,
  stock: variant.stock_quantity,
  price: priceFor(variant),
})) ?? [])
const pricing = computed(() => {
  const applicable = variants.value.filter(item => item.active).map(item => item.price)
  const prices = applicable.length ? applicable : [priceFor()]
  const minimum = Math.min(...prices.map(item => item.effective))
  const maximum = Math.max(...prices.map(item => item.effective))
  const original = prices.every(item => item.effective === minimum && item.original === prices[0]?.original)
    ? prices[0]?.original ?? null : null
  return { minimum, maximum, original, discount: original ? (original - minimum) * 100 / original : null }
})
const range = computed(() => pricing.value.minimum !== pricing.value.maximum)
const loadMessage = computed(() => loadError.value?.statusCode === 404 ? 'studio.missingProduct'
  : [401, 403].includes(loadError.value?.statusCode ?? 0) ? 'studio.loadDenied' : 'studio.loadFailed')
const publishIssue = computed(() => {
  if (!category.value?.is_visible) return 'inventory.categoryHidden'
  const config = configuration.value
  if (config?.options.length && (!config.variants.length || config.options.some(option => !option.values.length))) return 'config.publicationIncomplete'
})
const actions = computed(() => {
  const item = product.value
  return item ? inventoryActions.filter(action => inventoryCan(action, item) && (action !== 'publish' || !publishIssue.value)) : []
})
const actionIcons = {
  publish: 'solar:upload-linear', hide: 'solar:eye-closed-linear', archive: 'solar:archive-linear', restore: 'solar:restart-linear',
} satisfies Record<InventoryAction, string>
const root = useTemplateRef<HTMLElement>('root')
const content = useTemplateRef<HTMLElement>('content')
const more = useTemplateRef<HTMLButtonElement>('more')
const feedback = useTemplateRef<HTMLElement>('feedback')
const menuOpen = ref(false)
const modalOpen = ref(false)
const menuAnchor = shallowRef<HTMLElement | null>(null)
const modalAnchor = shallowRef<HTMLElement | null>(null)
const desktop = ref(false)
const chosen = ref<InventoryAction>()
const menuId = useId()
const modalId = useId()
const working = ref(false)
const notice = ref<{ key: string; error?: boolean }>()
const { $gsap } = useNuxtApp()
let motion: gsap.Context | undefined

function openMenu(event: MouseEvent) {
  desktop.value = matchMedia('(min-width: 901px)').matches
  menuAnchor.value = event.currentTarget as HTMLElement
  menuOpen.value = true
}
function openPreview(event: MouseEvent) {
  desktop.value = matchMedia('(min-width: 901px)').matches
  chosen.value = undefined
  modalAnchor.value = event.currentTarget as HTMLElement
  modalOpen.value = true
}
async function confirm(action: InventoryAction) {
  if (!actions.value.includes(action) || working.value) return
  menuOpen.value = false
  chosen.value = action
  modalAnchor.value = more.value
  await nextTick()
  modalOpen.value = true
}
async function transition() {
  const action = chosen.value
  if (!action || !actions.value.includes(action) || working.value) return
  working.value = true
  notice.value = undefined
  try {
    await $fetch('/api/admin/inventory', { method: 'POST', body: { action, ids: [id] } })
    clearNuxtData('admin-inventory')
    await refresh()
    notice.value = { key: 'nativeProductDetails.updated.' + action }
  } catch (cause) {
    const code = (cause as { data?: { statusMessage?: string } }).data?.statusMessage
    notice.value = {
      key: code === 'inventory_category_hidden' ? 'inventory.categoryHidden'
        : code === 'inventory_configuration_incomplete' ? 'config.publicationIncomplete'
        : code === 'inventory_state_conflict' ? 'inventory.conflict' : 'inventory.updateError',
      error: true,
    }
    if (code === 'inventory_state_conflict') await refresh()
  } finally {
    modalOpen.value = false
    working.value = false
  }
}

function enter(element?: HTMLElement | null) {
  if (!element || !motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motion.add(() => $gsap.fromTo(element, { opacity: .76, y: 5 }, {
    opacity: 1, y: 0, duration: .2, overwrite: true, clearProps: 'opacity,transform',
  }))
}
onMounted(() => {
  if ($gsap && root.value) motion = $gsap.context(() => {}, root.value)
  enter(content.value)
})
watch(canShow, ready => { if (ready) enter(content.value) }, { flush: 'post' })
watch(notice, () => enter(feedback.value), { flush: 'post' })
watch(modalOpen, async open => {
  if (open) return
  await nextTick()
  modalAnchor.value?.focus({ preventScroll: true })
})
onUnmounted(() => motion?.revert())
</script>

<template>
  <div ref="root" class="detail-bento street-objects">
    <header class="detail-header detail-panel">
      <NuxtLink class="detail-icon detail-back" to="/admin/produits" :aria-label="t('studio.back')" :title="t('studio.back')">
        <Icon name="solar:alt-arrow-left-linear" aria-hidden="true" />
      </NuxtLink>
      <div class="detail-heading">
        <div v-if="canShow && product" class="detail-heading-title">
          <h1>{{ product.name }}</h1>
          <span class="detail-publication" :data-state="product.publication"><span aria-hidden="true" />{{ t('config.publication.' + product.publication) }}</span>
        </div>
        <h1 v-else>{{ t('nativeProductDetails.title') }}</h1>
        <p v-if="canShow && (category || reference)" class="detail-meta">
          <span v-if="category">{{ category.name }}</span>
          <span v-if="reference">{{ t('nativeProductDetails.reference', { reference }) }}</span>
        </p>
      </div>
      <component :is="canShow ? 'span' : 'h1'" class="detail-mobile-title">{{ t('nativeProductDetails.title') }}</component>
      <template v-if="canShow">
        <div class="detail-header-actions">
          <button class="detail-button" type="button" aria-haspopup="dialog" @click="openPreview"><Icon name="solar:eye-linear" aria-hidden="true" />{{ t('nativeProductDetails.previewAction') }}</button>
          <NuxtLink v-if="editTo" class="detail-button detail-primary" :to="editTo"><Icon name="solar:pen-linear" aria-hidden="true" />{{ t('nativeProductDetails.edit') }}</NuxtLink>
        </div>
        <button v-if="actions.length" ref="more" class="detail-icon detail-more" type="button"
          :aria-label="t('nativeProductDetails.actions')" :aria-expanded="menuOpen" :aria-controls="menuId" :disabled="working" @click="openMenu">
          <Icon name="solar:menu-dots-bold-duotone" aria-hidden="true" />
        </button>
      </template>
    </header>

    <div v-if="notice" ref="feedback" class="detail-feedback" :data-error="notice.error || undefined" :role="notice.error ? 'alert' : 'status'">
      <Icon :name="notice.error ? 'solar:danger-circle-bold-duotone' : 'solar:check-circle-bold-duotone'" aria-hidden="true" />
      {{ t(notice.key) }}
    </div>

    <section v-if="!canShow" class="studio-panel studio-load detail-loader" :role="status === 'error' ? 'alert' : 'status'">
      <template v-if="status === 'error'">
        <Icon name="solar:danger-circle-bold-duotone" class="studio-load-warning" aria-hidden="true" />
        <h2>{{ t(loadMessage) }}</h2>
        <button v-if="loadMessage === 'studio.loadFailed'" type="button" class="detail-button" @click="refresh()">{{ t('studio.retry') }}</button>
        <NuxtLink v-else class="detail-button" to="/admin/produits">{{ t('studio.back') }}</NuxtLink>
      </template>
      <template v-else>
        <span class="studio-loader" aria-hidden="true" />
        <h2>{{ t('studio.native.productLoading') }}</h2>
        <p>{{ t('studio.native.productLoadingDetail') }}</p>
      </template>
    </section>

    <div v-else-if="product && configuration" ref="content" class="detail-content">
      <div class="detail-primary-grid">
        <AdminProductDetailMedia :images="gallery" :name="product.name" :edit-to="editTo" />

        <aside class="detail-inspector" :aria-label="t('nativeProductDetails.commercial')">
          <section class="detail-panel detail-commerce">
            <div class="detail-mobile-identity">
              <p v-if="category" class="detail-meta">{{ category.name }}</p>
              <h1>{{ product.name }}</h1>
              <div class="detail-meta">
                <span class="detail-publication" :data-state="product.publication"><span aria-hidden="true" />{{ t('config.publication.' + product.publication) }}</span>
                <span v-if="reference">{{ t('nativeProductDetails.reference', { reference }) }}</span>
              </div>
            </div>
            <h2>{{ t(range ? 'nativeProductDetails.priceRange' : 'config.effectivePrice') }}</h2>
            <div class="detail-price" :data-sale="pricing.original !== null || undefined">
              <template v-if="range">
                <span>{{ studioMoney.format(pricing.minimum) }} <span aria-hidden="true">–</span><span class="sr-only">{{ t('nativeProductDetails.to') }}</span> {{ studioMoney.format(pricing.maximum) }} <small>{{ t('nativeProductDetails.currency') }}</small></span>
              </template>
              <StreetPriceDisplay v-else :amount="pricing.minimum" />
            </div>
            <div v-if="pricing.original !== null && pricing.discount !== null" class="detail-price-sub">
              <del><span class="sr-only">{{ t('studio.native.originalPrice') }}</span><StreetPriceDisplay :amount="pricing.original" /></del>
              <span class="detail-discount">{{ t('nativeProductDetails.discount', { percent: studioMoney.format(Math.round(pricing.discount * 10) / 10) }) }}</span>
            </div>
            <p v-if="variants.some(item => item.active)" class="detail-subtle">{{ t(range ? 'nativeProductDetails.variablePrices' : 'nativeProductDetails.activeVariantPrice') }}</p>
          </section>

          <section class="detail-panel detail-state">
            <h2>{{ t('nativeProductDetails.availability') }}</h2>
            <dl class="detail-state-rows">
              <div><dt><Icon name="solar:box-minimalistic-linear" aria-hidden="true" />{{ t('config.availabilityLabel') }}</dt>
                <dd><span class="detail-availability" :data-state="previewAvailability">{{ t('config.availability.' + previewAvailability) }}</span></dd></div>
              <div><dt><Icon name="solar:layers-linear" aria-hidden="true" />{{ t('nativeProductDetails.stockTracking') }}</dt>
                <dd v-if="variants.length">{{ t('nativeProductDetails.byVariant') }}</dd>
                <dd v-else-if="configuration.stock_quantity !== null">{{ t('nativeProductDetails.stockUnits', configuration.stock_quantity) }}</dd>
                <dd v-else>{{ t('inventory.stock.untracked') }}</dd></div>
              <div><dt><Icon name="solar:shop-linear" aria-hidden="true" />{{ t('studio.native.publication') }}</dt>
                <dd>{{ t('config.publication.' + product.publication) }}</dd></div>
            </dl>
            <p v-if="product.publication === 'draft' && publishIssue" class="detail-publication-note"><Icon name="solar:info-circle-linear" aria-hidden="true" />{{ t(publishIssue) }}</p>
            <p v-else-if="product.publication === 'published' && category && !category.is_visible" class="detail-publication-note">
              <Icon name="solar:info-circle-linear" aria-hidden="true" />{{ t('nativeProductDetails.categoryHidden') }}
            </p>
          </section>
        </aside>
      </div>

      <section v-if="configuration.options.length || variants.length" class="detail-panel detail-variants" aria-labelledby="detail-variants-title">
        <header class="detail-panel-head"><h2 id="detail-variants-title">{{ t('nativeProductDetails.variants') }}</h2>
          <span v-if="variants.length" class="detail-count">{{ t('studio.native.variantCount', variants.length) }}</span></header>
        <dl v-if="configuration.options.length" class="detail-options">
          <div v-for="option in configuration.options" :key="option.id">
            <dt>{{ option.name }}</dt>
            <dd v-if="option.values.length"><span v-for="value in option.values" :key="value.id">{{ value.label }}</span></dd>
            <dd v-else class="detail-subtle">{{ t('nativeProductDetails.noValues') }}</dd>
          </div>
        </dl>
        <table v-if="variants.length" class="detail-variant-table" aria-labelledby="detail-variants-title" role="table">
          <thead role="rowgroup"><tr role="row">
            <th scope="col" role="columnheader">{{ t('nativeProductDetails.variant') }}</th>
            <th scope="col" role="columnheader">{{ t('config.effectivePrice') }}</th>
            <th scope="col" role="columnheader">{{ t('nativeProductDetails.availability') }}</th>
            <th scope="col" role="columnheader">{{ t('studio.native.sections.availability') }}</th>
          </tr></thead>
          <tbody role="rowgroup">
            <tr v-for="variant in variants" :key="variant.id" role="row">
              <th scope="row" role="rowheader">
                <strong>{{ variant.title || t('nativeProductDetails.variant') }}</strong>
                <small v-if="variant.reference">{{ variant.reference }}</small>
              </th>
              <td class="detail-variant-price" role="cell">
                <StreetPriceDisplay :amount="variant.price.effective" />
                <del v-if="variant.price.original !== null"><span class="sr-only">{{ t('studio.native.originalPrice') }}</span><StreetPriceDisplay :amount="variant.price.original" /></del>
              </td>
              <td class="detail-variant-state" role="cell"><span class="detail-availability" :data-state="variant.active ? variant.availability : 'inactive'">
                {{ t(variant.active ? 'config.availability.' + variant.availability : 'nativeProductDetails.inactiveVariant') }}
              </span></td>
              <td class="detail-variant-stock" role="cell">{{ variant.stock === null ? t('inventory.stock.untracked') : t('nativeProductDetails.stockUnits', variant.stock) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <div v-if="description.length || care.length || configuration.specifications.length || configuration.highlights.length" class="detail-information">
        <section v-if="description.length || care.length" class="detail-panel detail-description">
          <div v-if="description.length"><h2>{{ t('nativeProductDetails.description') }}</h2><p v-for="(paragraph, index) in description" :key="index">{{ paragraph }}</p></div>
          <div v-if="care.length"><h2>{{ t('nativeProductDetails.care') }}</h2><p v-for="(paragraph, index) in care" :key="index">{{ paragraph }}</p></div>
        </section>
        <section v-if="configuration.specifications.length || configuration.highlights.length" class="detail-panel detail-specs">
          <div v-if="configuration.specifications.length">
            <h2>{{ t('config.specifications') }}</h2>
            <dl><div v-for="item in configuration.specifications" :key="item.id"><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></div></dl>
          </div>
          <div v-if="configuration.highlights.length">
            <h2>{{ t('config.highlights') }}</h2>
            <ul><li v-for="item in configuration.highlights" :key="item.id">{{ item.body }}</li></ul>
          </div>
        </section>
      </div>
      <p v-if="modified" class="detail-panel detail-date"><Icon name="solar:calendar-linear" aria-hidden="true" />{{ t('nativeProductDetails.modified') }} <time :datetime="modified.time">{{ modified.label }}</time></p>

      <footer class="detail-mobile-actions" :data-single="!editTo || undefined">
        <button class="detail-button" type="button" aria-haspopup="dialog" @click="openPreview"><Icon name="solar:eye-linear" aria-hidden="true" />{{ t('nativeProductDetails.previewAction') }}</button>
        <NuxtLink v-if="editTo" class="detail-button detail-primary" :to="editTo"><Icon name="solar:pen-linear" aria-hidden="true" />{{ t('nativeProductDetails.edit') }}</NuxtLink>
      </footer>
    </div>

    <AdminWorkspaceLayer v-model="menuOpen" v-model:anchor="menuAnchor" :desktop="desktop" :above="false" variant="options"
      appearance="shell" class="workspace-shell-layer detail-layer detail-menu" :label="menuId" :title="t('nativeProductDetails.actions')">
      <div class="workspace-layer-section">
        <button v-for="action in actions" :key="action" type="button" class="workspace-layer-item"
          :data-danger="action === 'archive' || undefined" @click="confirm(action)">
          <Icon :name="actionIcons[action]" aria-hidden="true" />{{ t('inventory.actions.' + action) }}
        </button>
      </div>
    </AdminWorkspaceLayer>

    <AdminWorkspaceLayer v-model="modalOpen" v-model:anchor="modalAnchor" :desktop="false" :above="false" :center="desktop" variant="filters"
      appearance="shell" class="workspace-shell-layer detail-layer" :data-mode="chosen ? 'confirm' : 'preview'"
      :label="modalId" :title="t(chosen ? 'inventory.actions.' + chosen : 'nativeProductDetails.privatePreview')">
      <template v-if="chosen">
        <strong class="detail-confirm-name">{{ product?.name }}</strong>
        <p class="detail-subtle">{{ t('nativeProductDetails.consequences.' + chosen) }}</p>
      </template>
      <div v-else-if="product" class="detail-preview">
        <AdminProductStudioPreview studio read-only :name="product.name" :category="category?.name" :cover="cover" :availability="previewAvailability"
          :price="pricing.original ?? pricing.minimum" :promotion="pricing.original === null ? null : pricing.minimum" :options="previewOptions">
          <template v-if="range" #prices>
            <strong>{{ studioMoney.format(pricing.minimum) }} – {{ studioMoney.format(pricing.maximum) }} {{ t('nativeProductDetails.currency') }}</strong>
          </template>
        </AdminProductStudioPreview>
        <p class="detail-preview-note"><Icon name="solar:info-circle-linear" aria-hidden="true" />{{ t('nativeProductDetails.previewNote') }}</p>
      </div>
      <template v-if="chosen" #footer>
        <button class="detail-button" type="button" :disabled="working" @click="modalOpen = false">{{ t('inventory.cancel') }}</button>
        <button class="detail-button detail-primary" type="button" :disabled="working" @click="transition">
          {{ t(working ? 'inventory.working' : 'inventory.confirm') }}
        </button>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/product-detail-admin.css"></style>
