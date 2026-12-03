<script setup lang="ts">
import { inventoryActions, inventoryAvailability, inventoryCan, inventoryPageSize, inventorySorts, inventoryTabs, type Inventory, type InventoryAction, type InventoryProduct } from '~~/shared/admin-inventory'
definePageMeta({layout:'workspace',middleware:'admin'})
const {t}=useI18n()
const route=useRoute()
const number=new Intl.NumberFormat('fr-BJ')
const price=(amount:number)=>t('currency',{amount:number.format(amount)})
const query=(key:string)=>typeof route.query[key]==='string' ? route.query[key] : undefined
const params=computed(()=>Object.fromEntries(['q','category','tab','availability','promo','min','max','sort','page'].flatMap(key=>query(key) ? [[key,query(key)]] : [])))
const requestKey=computed(()=>JSON.stringify(params.value))
const {data,error,pending,refresh}=await useAsyncData('admin-inventory',(_, {signal})=>$fetch<Inventory>('/api/admin/inventory',{query:params.value,signal}),{server:false,watch:[requestKey]})
const tab=computed(()=>inventoryTabs.find(key=>key===query('tab'))||'all')
const selectedCategory=computed(()=>data.value?.categories.find(item=>item.id===query('category'))?.name)
const page=computed(()=>data.value?.page||1)
const pages=computed(()=>Math.ceil((data.value?.matches||0)/inventoryPageSize))
const numbers=computed(()=>Array.from({length:Math.min(5,pages.value)},(_,i)=>Math.max(1,Math.min(page.value-2,pages.value-4))+i))
const products=computed(()=>data.value?.products||[])
const mobile=ref(false)
const preferred=useCookie<'desk'|'showroom'|null>('sneaklab-inventory-view',{default:()=>null,maxAge:31536000,sameSite:'lax'})
const view=computed(()=>preferred.value||(mobile.value?'showroom':'desk'))
const selection=ref<string[]>([])
const selected=computed(()=>products.value.filter(product=>selection.value.includes(product.id)))
const allSelected=computed(()=>products.value.length>0 && selected.value.length===products.value.length)
const bulk=computed(()=>selected.value.length ? inventoryActions.filter(action=>selected.value.every(product=>inventoryCan(action,product))) : [])
const search=ref(query('q')||'')
const feedback=ref<{message:string;error:boolean}>()
const layer=ref<'category'|'tab'|'filters'|'product'|'bulk'|'confirm'>('category')
const layerOpen=ref(false)
const anchor=shallowRef<HTMLElement|null>(null)
const layerId=useId()
const filtersId=useId()
const product=ref<InventoryProduct>()
const confirmation=ref<{action:InventoryAction;items:InventoryProduct[]}>()
const working=ref(false)
const advanced=reactive({availability:'',promo:false,min:'',max:'',sort:'newest'})
const stockOptions=computed(()=>[{value:'',label:t('inventory.any')},...inventoryAvailability.map(value=>({value,label:t('inventory.stock.'+value)}))])
const sortOptions=computed(()=>inventorySorts.map(value=>({value,label:t('inventory.sorts.'+value)})))
const filterCount=computed(()=>['promo','availability','min','max'].filter(key=>query(key)).length)
const actionIcons:Record<InventoryAction,string>={publish:'ph:check',hide:'ph:eye-slash',archive:'ph:archive',restore:'ph:arrow-counter-clockwise'}
const invalidRange=computed(()=>advanced.min!=='' && advanced.max!=='' && Number(advanced.min)>Number(advanced.max))
const layerTitle=computed(()=>layer.value==='product' ? product.value?.name || '' : layer.value==='confirm' && confirmation.value ? t('inventory.actions.'+confirmation.value.action) : t('inventory.layers.'+layer.value))
let timer:ReturnType<typeof setTimeout>|undefined
let viewport:MediaQueryList|undefined
const updateViewport=()=>{mobile.value=viewport?.matches??false;layerOpen.value=false}
onMounted(()=>{
  viewport=window.matchMedia('(max-width:900px)')
  updateViewport()
  viewport.addEventListener('change',updateViewport)
})
onUnmounted(()=>{clearTimeout(timer);viewport?.removeEventListener('change',updateViewport)})
watch(requestKey,()=>{
  clearTimeout(timer)
  search.value=query('q')||''
  selection.value=[]
  layerOpen.value=false
})
watch(error, failure=>{if(failure?.statusCode===401||failure?.statusCode===403) void navigateTo('/admin/connexion')})
useSeoMeta({title:()=>t('workspace.products'),robots:'noindex, nofollow'})
function change(values:Record<string,string|undefined>, reset=true, replace=false) {
  return navigateTo({path:'/admin/produits',query:{...route.query,...(reset?{page:undefined}:{}),...values}},{replace})
}
function schedule(value:string) {
  search.value=value
  clearTimeout(timer)
  timer=setTimeout(()=>{void change({q:value.trim()||undefined},true,true)},260)
}
function clearFilters() {
  clearTimeout(timer)
  search.value=''
  return change({q:undefined,category:undefined,tab:undefined,availability:undefined,promo:undefined,min:undefined,max:undefined,sort:undefined})
}
function openLayer(kind:typeof layer.value,event:MouseEvent,item?:InventoryProduct) {
  if(kind==='filters') Object.assign(advanced,{availability:query('availability')||'',promo:query('promo')==='1',min:query('min')||'',max:query('max')||'',sort:query('sort')||'newest'})
  anchor.value=event.currentTarget as HTMLElement
  product.value=item
  layer.value=kind
  layerOpen.value=true
}
function choose(values:Record<string,string|undefined>) {
  layerOpen.value=false
  void change(values)
}
function applyFilters() {
  if(invalidRange.value) return
  choose({availability:advanced.availability||undefined,promo:advanced.promo?'1':undefined,min:advanced.min!==''?String(advanced.min):undefined,max:advanced.max!==''?String(advanced.max):undefined,sort:advanced.sort==='newest'?undefined:advanced.sort})
}
function toggle(id:string) {
  selection.value=selection.value.includes(id)?selection.value.filter(value=>value!==id):[...selection.value,id]
}
const togglePage=()=>{selection.value=allSelected.value?[]:products.value.map(item=>item.id)}
const status=(item:InventoryProduct)=>item.online?'online':item.publication==='published'?'hidden':item.publication
const tabCount=(key:typeof inventoryTabs[number])=>data.value?.counts[key==='all'?'total':key]
const image=(value:string|null)=>value && /^\/images\/[\w./-]+$/.test(value) && !value.includes('..') ? value : undefined
function ask(action:InventoryAction,items:InventoryProduct[]) {
  confirmation.value={action,items}
  layer.value='confirm'
  layerOpen.value=true
}
async function mutate() {
  if(!confirmation.value || working.value) return
  const {action,items}=confirmation.value
  working.value=true
  try {
    const result=await $fetch<{changed:number}>('/api/admin/inventory',{method:'POST',body:{action,ids:items.map(item=>item.id)}})
    feedback.value={message:t('inventory.updated',result.changed),error:false}
    selection.value=[]
    layerOpen.value=false
    clearNuxtData('workspace-dashboard')
    await refresh()
    if(data.value && Number(query('page')||1)!==data.value.page) await change({page:data.value.page>1?String(data.value.page):undefined},false,true)
  } catch(failure) {
    const status=(failure as {data?:{statusMessage?:string}}).data?.statusMessage
    feedback.value={message:t(status==='inventory_configuration_incomplete'?'config.publicationIncomplete':status==='inventory_category_hidden'?'inventory.categoryHidden':status==='inventory_state_conflict'?'inventory.conflict':'inventory.updateError'),error:true}
    layerOpen.value=false
    await refresh()
  } finally {working.value=false}
}
</script>

<template>
  <div class="inventory" :aria-busy="pending">
    <header class="inventory-intro">
      <div><h1><span class="workspace-stripes" aria-hidden="true" />{{ t('workspace.products') }}</h1><p><span>{{ t('inventory.intro') }}</span><span class="inventory-intro-short">{{ t('inventory.introShort') }}</span></p></div>
      <AdminWorkspaceAction to="/admin/produits/nouveau" :label="t('workspace.addProduct')" :compact-label="t('workspace.add')" />
    </header>
    <div class="inventory-summary">
      <div class="inventory-total"><strong>{{ data?.counts.total ?? '—' }}</strong>{{ t('inventory.total') }}</div>
      <div class="inventory-metrics">
        <div v-for="key in (['online','hidden','promotion'] as const)" :key="key" :data-tone="key"><strong>{{ data?.counts[key] ?? '—' }}</strong><span>{{ t('workspace.'+key) }}</span></div>
      </div>
    </div>
    <nav class="inventory-tabs" :aria-label="t('inventory.publication')">
      <button v-for="key in inventoryTabs" :key="key" type="button" :aria-pressed="tab===key" @click="change({tab:key==='all'?undefined:key})">
        {{ t('inventory.tabs.'+key) }}<template v-if="tabCount(key)!==undefined"> ({{ tabCount(key) }})</template>
      </button>
    </nav>
    <div class="inventory-tools">
      <div class="inventory-search"><StreetTextInput appearance="workspace" hide-label icon="ph:magnifying-glass"
        :model-value="search" :label="t('inventory.search')" :placeholder="t('inventory.search')" type="search" maxlength="100" @update:model-value="schedule($event ?? '')">
        <template #trailing><button v-if="search" type="button" :aria-label="t('inventory.clearSearch')" @click="schedule('')"><Icon name="ph:x" /></button></template>
      </StreetTextInput></div>
      <button class="workspace-button inventory-tab-mobile" type="button" :aria-expanded="layerOpen && layer==='tab'" :aria-controls="layerId" @click="openLayer('tab',$event)"><span>{{ t('inventory.tabs.'+tab) }}<template v-if="tabCount(tab)!==undefined"> ({{ tabCount(tab) }})</template></span><Icon name="ph:caret-down" aria-hidden="true" /></button>
      <button class="workspace-button inventory-category" type="button" :data-selected="!!selectedCategory"
        :aria-label="selectedCategory ? t('inventory.category') + ' — ' + selectedCategory : t('inventory.category')"
        :title="selectedCategory" :aria-expanded="layerOpen && layer==='category'" :aria-controls="layerId" @click="openLayer('category',$event)">
        <Icon class="inventory-category-icon" name="ph:folder-simple" aria-hidden="true" /><span class="inventory-category-label">{{ selectedCategory || t('inventory.category') }}</span><Icon class="inventory-category-chevron" name="ph:caret-down" aria-hidden="true" />
      </button>
      <button class="workspace-button inventory-filter" type="button" :aria-label="t('inventory.layers.filters')" :aria-expanded="layerOpen && layer==='filters'" @click="openLayer('filters',$event)">
        <Icon name="ph:funnel" /><span>{{ t('inventory.layers.filters') }}</span><b v-if="filterCount">{{ filterCount }}</b>
      </button>
      <AdminWorkspaceSegments class="inventory-views" :second="view==='showroom'" :label="t('inventory.view')"
        :first-label="t('inventory.desk')" :second-label="t('inventory.showroom')" @change="preferred=$event?'showroom':'desk'" />
    </div>

    <div v-if="feedback" class="inventory-feedback" :role="feedback.error?'alert':'status'">
      <span>{{ feedback.message }}</span><button type="button" :aria-label="t('foundation.controls.close')" @click="feedback=undefined"><Icon name="ph:x" /></button>
    </div>
    <div v-if="selected.length" class="inventory-selection">
      <button type="button" :aria-label="t('inventory.clearSelection')" @click="selection=[]"><Icon name="ph:x" /></button>
      <strong>{{ t('inventory.selected',selected.length) }}</strong>
      <div v-if="bulk.length" class="inventory-bulk-desktop"><button v-for="action in bulk" :key="action" class="workspace-button" type="button" @click="anchor=$event.currentTarget as HTMLElement; ask(action,selected)"><Icon :name="actionIcons[action]" aria-hidden="true" />{{ t('inventory.actions.'+action) }}</button></div>
      <button v-if="bulk.length" class="workspace-button inventory-bulk-mobile" type="button" @click="openLayer('bulk',$event)">{{ t('inventory.layers.bulk') }}</button>
      <span v-else class="inventory-no-bulk">{{ t('inventory.noCommonAction') }}</span>
    </div>
    <label v-if="products.length && (view==='showroom' || mobile)" class="inventory-select-page">
      <input type="checkbox" :checked="allSelected" :indeterminate="selected.length>0&&!allSelected" @change="togglePage">{{ t('inventory.selectPage') }}
    </label>

    <div v-if="error" class="inventory-empty" role="alert"><Icon name="ph:warning-circle" /><strong>{{ t('inventory.error') }}</strong><div class="inventory-layer-actions"><button type="button" class="workspace-button" @click="refresh()">{{ t('admin.retry') }}</button><button v-if="Object.keys(params).length" type="button" class="workspace-button" @click="clearFilters">{{ t('inventory.clearFilters') }}</button></div></div>
    <div v-else-if="!data || pending" class="inventory-items" :data-view="view" aria-hidden="true">
      <div v-for="i in (view==='desk'?6:4)" :key="i" class="inventory-row inventory-skeleton"><span /><span /></div>
    </div>
    <div v-else-if="!products.length" class="inventory-empty">
      <Icon :name="data.counts.total ? 'ph:magnifying-glass' : 'ph:package'" /><strong>{{ t(data.counts.total?'inventory.noResults':'workspace.empty') }}</strong>
      <button v-if="data.counts.total" type="button" class="workspace-button" @click="clearFilters">{{ t('inventory.clearFilters') }}</button>
      <AdminWorkspaceAction v-else to="/admin/produits/nouveau" :label="t('workspace.addProduct')" />
    </div>
    <section v-else class="inventory-items" :data-view="view" :aria-label="t('workspace.products')">
      <div v-if="view==='desk'" class="inventory-columns">
        <input type="checkbox" :aria-label="t('inventory.selectPage')" :checked="allSelected" :indeterminate="selected.length>0&&!allSelected" @change="togglePage">
        <span>{{ t('inventory.product') }}</span><span>{{ t('inventory.category') }}</span><span>{{ t('inventory.price') }}</span><span>{{ t('inventory.variantLabel') }}</span><span>{{ t('inventory.availability') }}</span><span>{{ t('inventory.publication') }}</span><span />
      </div>
      <article v-for="item in products" :key="item.id" class="inventory-row" :data-selected="selection.includes(item.id)">
        <input type="checkbox" :checked="selection.includes(item.id)" :aria-label="t('inventory.select',{name:item.name})" @change="toggle(item.id)">
        <div class="inventory-identity"><div class="inventory-photo"><img v-if="image(item.image)" :src="image(item.image)" alt="" loading="lazy" @error="($event.target as HTMLImageElement).hidden=true"><Icon name="ph:image" aria-hidden="true" /></div>
          <div><strong>{{ item.name }}</strong><small>{{ view==='desk'?'#'+item.reference:item.category }}</small></div>
        </div>
        <span class="inventory-row-category">{{ item.category }}</span>
        <div class="inventory-price"><del v-if="item.price<item.regular">{{ price(item.regular) }}</del><strong :class="{ 'inventory-discount':item.price<item.regular }">{{ price(item.price) }}</strong></div>
        <small class="inventory-variants">{{ item.variants ? t('inventory.variants',item.variants) : t('inventory.noVariants') }}</small>
        <div class="inventory-availability"><span class="workspace-badge" :data-status="item.availability==='available'?'online':item.availability">{{ t('inventory.stock.'+item.availability) }}</span></div>
        <div class="inventory-status"><span class="workspace-badge" :data-status="status(item)">{{ t('workspace.states.'+status(item)) }}</span><span v-if="item.promotion" class="workspace-badge" data-status="promotion">{{ t('workspace.promotionShort') }}</span></div>
        <button class="inventory-row-menu" type="button" :aria-label="t('inventory.productActions',{name:item.name})" :aria-expanded="layerOpen && product?.id===item.id && layer==='product'" @click="openLayer('product',$event,item)"><Icon name="ph:dots-three" /></button>
      </article>
    </section>
    <nav v-if="data && data.matches>0 && !error" class="inventory-pagination" :aria-label="t('inventory.pagination')">
      <span>{{ t('inventory.range',{first:(page-1)*12+1,last:Math.min(page*12,data.matches),total:data.matches}) }}</span>
      <div><button type="button" class="workspace-button" :disabled="page<=1" :aria-label="t('inventory.prev')" @click="change({page:String(page-1)},false)"><Icon name="ph:arrow-left" /></button>
        <button v-for="n in numbers" :key="n" type="button" class="workspace-button inventory-page-number" :aria-current="n===page?'page':undefined" @click="change({page:String(n)},false)">{{ n }}</button>
        <button type="button" class="workspace-button" :disabled="page>=pages" :aria-label="t('inventory.next')" @click="change({page:String(page+1)},false)"><Icon name="ph:arrow-right" /></button></div>
    </nav>

    <AdminWorkspaceLayer v-model="layerOpen" v-model:anchor="anchor" :label="layerId"
      :title="layer==='filters' ? t('inventory.advancedTitle') : layerTitle" :center="layer==='confirm'&&!mobile"
      :desktop="!mobile && layer!=='confirm'" :above="false" :variant="layer==='filters'?'filters':layer==='category'?'options':undefined">
      <div v-if="layer==='category'||layer==='tab'" class="inventory-options">
        <template v-if="layer==='category'">
          <button class="workspace-layer-item" type="button" :aria-pressed="!query('category')" @click="choose({category:undefined})"><Icon name="ph:folders" /><span>{{ t('inventory.allCategories') }}</span><Icon v-if="!query('category')" name="ph:check" /></button>
          <button v-for="item in data?.categories" :key="item.id" type="button" class="workspace-layer-item" :aria-pressed="query('category')===item.id" @click="choose({category:item.id})"><Icon name="ph:folder-simple" /><span>{{ item.name }}</span><Icon v-if="query('category')===item.id" name="ph:check" /></button>
          <p v-if="!data?.categories.length" class="inventory-option-note" role="status">{{ t(error?'inventory.categoriesUnavailable':!data?'inventory.loadingCategories':'inventory.noCategories') }}</p>
        </template>
        <button v-for="key in layer==='tab'?inventoryTabs:[]" :key="key" type="button" class="workspace-layer-item" :aria-pressed="tab===key" @click="choose({tab:key==='all'?undefined:key})"><Icon name="ph:circle" />{{ t('inventory.tabs.'+key) }} <span v-if="tabCount(key)!==undefined">{{ tabCount(key) }}</span></button>
      </div>
      <form v-else-if="layer==='filters'" :id="filtersId" class="inventory-filters" @submit.prevent="applyFilters">
        <label class="inventory-check"><input v-model="advanced.promo" type="checkbox">{{ t('workspace.promotion') }}</label>
        <StreetSelect v-model="advanced.availability" appearance="workspace" :label="t('inventory.availability')" :options="stockOptions" />
        <div class="inventory-prices"><label>{{ t('inventory.min') }}<input v-model="advanced.min" class="workspace-number" placeholder="0" type="number" inputmode="numeric" min="0" max="2147483647"></label><label>{{ t('inventory.max') }}<input v-model="advanced.max" class="workspace-number" placeholder="—" type="number" inputmode="numeric" min="0" max="2147483647"></label></div>
        <StreetSelect v-model="advanced.sort" appearance="workspace" :label="t('inventory.sort')" :options="sortOptions" />
        <p v-if="invalidRange" role="alert">{{ t('inventory.invalidRange') }}</p>
      </form>
      <div v-else-if="layer==='product'&&product" class="inventory-options">
        <p class="inventory-context-name">{{ product.name }} <small>#{{ product.reference }}</small></p>
        <NuxtLink class="workspace-layer-item" :to="'/admin/produits/'+product.id" @click="layerOpen=false"><Icon name="ph:eye" />{{ t('config.detail') }}</NuxtLink>
        <NuxtLink class="workspace-layer-item" :to="'/admin/produits/'+product.id+'/modifier'" @click="layerOpen=false"><Icon name="ph:pencil-simple" />{{ t('inventory.edit') }}</NuxtLink>
        <button v-for="action in inventoryActions.filter(action=>product&&inventoryCan(action,product))" :key="action" type="button" class="workspace-layer-item" @click="product && ask(action,[product])"><Icon :name="actionIcons[action]" />{{ t('inventory.actions.'+action) }}</button>
      </div>
      <div v-else-if="layer==='bulk'" class="inventory-options"><button v-for="action in bulk" :key="action" type="button" class="workspace-layer-item" @click="ask(action,selected)"><Icon :name="actionIcons[action]" />{{ t('inventory.actions.'+action) }}</button></div>
      <div v-else-if="confirmation" class="inventory-confirm">
        <Icon name="ph:package" aria-hidden="true" /><strong>{{ confirmation.items.length===1?confirmation.items[0]?.name:t('inventory.selected',confirmation.items.length) }}</strong>
        <p>{{ t('inventory.consequences.'+confirmation.action) }}</p><div class="inventory-layer-actions">
          <button type="button" class="workspace-button" :disabled="working" @click="layerOpen=false">{{ t('inventory.cancel') }}</button>
          <button type="button" class="workspace-button inventory-accent" :disabled="working" @click="mutate">{{ t(working?'inventory.working':'inventory.confirm') }}</button>
        </div>
      </div>
      <template #footer><div class="inventory-layer-actions"><button type="button" class="workspace-button" @click="layerOpen=false; clearFilters()">{{ t('inventory.reset') }}</button><button type="submit" :form="filtersId" class="workspace-button inventory-accent" :disabled="invalidRange">{{ t('inventory.apply') }}</button></div></template>
    </AdminWorkspaceLayer>
  </div>
</template>
<style src="~/assets/css/admin-inventory.css"></style>
