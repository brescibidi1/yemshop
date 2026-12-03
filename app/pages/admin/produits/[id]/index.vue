<script setup lang="ts">
import { studioImageUrl } from '~~/shared/product-media'
import type { StudioData } from '~~/shared/product-studio'
import type { InventoryAction } from '~~/shared/admin-inventory'
definePageMeta({ layout:'workspace', middleware:'admin', key: route => route.path })
const { t } = useI18n()
const id = String(useRoute().params.id)
const { data, status, refresh } = await useAsyncData('studio-detail:' + id, (_, { signal }) =>
  $fetch<StudioData>('/api/admin/product-studio', { query: { id }, signal }), { server:false })
const product = computed(() => data.value?.product)
const configuration = computed(() => product.value ? readStudioConfiguration(product.value) : null)
const gallery = computed(() => [...(product.value?.product_images ?? [])].sort((a,b) => a.sort_order - b.sort_order)
  .map(item => ({ id:item.id, url:studioImageUrl(item,id), name:item.alt_text, cover:item.is_primary })))
const cover = computed(() => gallery.value.find(item => item.cover) ?? gallery.value[0])
const working = ref(false)
const message = ref('')
const error = ref(false)
const open = ref(false)
const preview = ref(false)
const desktop = ref(false)
const anchor = shallowRef<HTMLElement|null>(null)
const layerId = useId()
const action = ref<InventoryAction>('publish')
const actions = computed<InventoryAction[]>(() => {
  if (product.value?.publication === 'archived') return ['restore']
  if (product.value?.publication === 'published') return ['hide','archive']
  return ['publish','archive']
})
function show(event: MouseEvent, transition?: InventoryAction) {
  preview.value = !transition
  if (transition) action.value = transition
  anchor.value = event.currentTarget as HTMLElement
  desktop.value = matchMedia('(min-width:901px)').matches
  open.value = true
}
async function transition() {
  if (working.value) return
  working.value = true
  try {
    await $fetch('/api/admin/inventory', { method:'POST', body:{ action:action.value, ids:[id] } })
    open.value = false
    clearNuxtData('admin-inventory')
    await refresh()
    message.value = 'studio.saved'
    error.value = false
  } catch (cause) {
    const code = (cause as { data?: { statusMessage?: string } }).data?.statusMessage
    message.value = code === 'inventory_category_hidden' ? 'inventory.categoryHidden'
      : code === 'inventory_configuration_incomplete' ? 'config.publicationIncomplete' : 'inventory.updateError'
    error.value = true
    open.value = false
  } finally { working.value = false }
}
</script>

<template>
  <div class="street-objects studio-detail">
    <NuxtLink class="workspace-button" to="/admin/produits"><Icon name="ph:arrow-left" />{{ t('studio.back') }}</NuxtLink>
    <p v-if="status === 'pending' || status === 'idle'" role="status">{{ t('studio.loading') }}</p>
    <StreetInlineFeedback v-else-if="!product || !configuration" tone="error">{{ t('studio.loadFailed') }}</StreetInlineFeedback>
    <template v-else>
      <div class="studio-heading">
        <div><h1><span class="workspace-stripes" aria-hidden="true" />{{ product.name }}</h1><p>{{ product.reference }} · {{ t('config.publication.' + product.publication) }}</p></div>
        <NuxtLink v-if="product.publication !== 'archived'" class="workspace-primary" :to="'/admin/produits/'+id+'/modifier'"><Icon name="ph:pencil-simple" />{{ t('inventory.edit') }}</NuxtLink>
      </div>
      <StreetInlineFeedback v-if="message" :tone="error ? 'error' : 'success'">{{ t(message) }}</StreetInlineFeedback>
      <div class="studio-detail-content">
        <section class="studio-panel">
          <AdminProductStudioPreview :name="product.name" :category="data?.categories.find(item => item.id === product?.category_id)?.name" :cover="cover" :price="product.regular_price_xof" :promotion="product.promotional_price_xof" />
          <div class="studio-detail-actions">
            <button class="workspace-button" type="button" @click="show($event)"><Icon name="ph:eye" />{{ t('studio.preview') }}</button>
            <button v-for="item in actions" :key="item" class="workspace-button" type="button" @click="show($event,item)">{{ t('inventory.actions.'+item) }}</button>
          </div>
        </section>
        <section class="studio-panel">
          <h2>{{ t('config.specifications') }}</h2>
          <p v-for="(paragraph,index) in product.description" :key="index">{{ paragraph }}</p>
          <AdminProductConfigurationOverview :configuration="configuration" :price="product.regular_price_xof" :promo="product.promotional_price_xof" :photos="gallery" />
        </section>
      </div>
      <AdminWorkspaceLayer v-model="open" v-model:anchor="anchor" class="studio-layer" :desktop="false" :above="false" :center="desktop" variant="filters" :label="layerId" :title="t(preview ? 'studio.preview' : 'inventory.actions.'+action)">
        <AdminProductStudioPreview v-if="preview" :name="product.name" :cover="cover" :price="product.regular_price_xof" :promotion="product.promotional_price_xof" />
        <p v-else>{{ product.name }}</p>
        <template v-if="!preview" #footer>
          <button class="workspace-button" type="button" @click="open=false">{{ t('inventory.cancel') }}</button>
          <button class="workspace-button studio-dialog-primary" type="button" :disabled="working" @click="transition">{{ t('inventory.confirm') }}</button>
        </template>
      </AdminWorkspaceLayer>
    </template>
  </div>
</template>

<style scoped>
.studio-detail { display:grid; gap:12px; background:transparent; }
.studio-detail > .workspace-button { justify-self:start; }
.studio-detail-content { display:grid; grid-template-columns:minmax(200px,315px) minmax(0,1fr); gap:14px; align-items:start; }
.studio-detail-actions { display:flex; flex-wrap:wrap; gap:7px; margin-top:10px; }
@media(max-width:900px) { .studio-detail-content { grid-template-columns:1fr; } .studio-detail .studio-heading { display:flex; flex-wrap:wrap; } }
</style>
