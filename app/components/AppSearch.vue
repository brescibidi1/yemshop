<script setup lang="ts">
import type { gsap } from 'gsap'
import { isCatalogRequestPending, pieceMatchesCategory, useCatalogRetry } from '~/composables/useShopCatalog'
import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'

const { t, pieceName, pieceDescription, pieceAlt, formatPrice } = useShopText()
const { $gsap } = useNuxtApp()
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const resultsBody = useTemplateRef<HTMLElement>('resultsBody')
const { data: categories, status: categoryStatus, error: categoryError, refresh: refreshCategories } = useShopCategories()
const discovery = computed(() => (categories.value ?? []).slice(0, 5))
const { data: products, status: catalogStatus, error: catalogError, refresh: refreshCatalog } = useShopCatalog()
let motion: gsap.Context | undefined
let reducedMotion: MediaQueryList | undefined
let closing = false
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const field = useTemplateRef<HTMLInputElement>('field')
const query = ref('')
const root = useTemplateRef<HTMLElement>('root')
const sheet = useTemplateRef<HTMLElement>('sheet')
const isMobile = ref(false)
const expanded = ref(false)
const route = useRoute()
let media: MediaQueryList | undefined

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

const terms = computed(() => normalize(query.value).split(' ').filter(Boolean))
const catalog = computed(() => (products.value?.products ?? []).flatMap(piece => {
  const name = pieceName(piece)
  const category = categories.value?.find(category => pieceMatchesCategory(piece, category))?.name
  if (!category) return []
  const phrases = [
    name,
    category,
    pieceDescription(piece),
    pieceAlt(piece),
    piece.reference,
  ].map(normalize)
  return {
    piece,
    name,
    category,
    searchText: [...phrases, ...phrases.map(phrase => phrase.replaceAll(' ', ''))].join(' '),
  }
}))
const results = computed(() => catalog.value.filter(entry => terms.value.every(term => entry.searchText.includes(term))))
const { retrying, retry } = useCatalogRetry(
  () => categoryError.value ? refreshCategories() : undefined,
  () => catalogError.value ? refreshCatalog() : undefined,
)
const searchState = computed(() => {
  if (retrying.value) return 'loading'
  if (catalogError.value || categoryError.value) return 'failure'
  if (isCatalogRequestPending(products.value, catalogStatus.value) || isCatalogRequestPending(categories.value, categoryStatus.value)) return 'loading'
  if (results.value.length) return 'results'
  if (!catalog.value.length) return 'catalog'
  return 'search'
})
async function retrySearch() {
  await retry()
  if (expanded.value) field.value?.focus()
}


function animate(element: Element, from: gsap.TweenVars | undefined, to: gsap.TweenVars, done?: () => void) {
  if (!motion || !$gsap || reducedMotion?.matches) {
    done?.()
    return
  }

  motion.add(() => {
    const options = { ...to, overwrite: true, clearProps: 'opacity,transform,clipPath', onComplete: done }
    if (from) $gsap.fromTo(element, from, options)
    else $gsap.to(element, options)
  })
}

function showPanel(element: Element, done: () => void) {
  animate(element, { opacity: 0, y: -5, clipPath: 'inset(0 0 12% 0 round 16px)' }, {
    opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0 round 16px)', duration: .22, ease: 'power2.out',
  }, done)
}

function hidePanel(element: Element, done: () => void) {
  animate(element, undefined, { opacity: 0, y: -4, duration: .13, ease: 'power1.in' }, done)
}

function resetPanel(element: Element) {
  $gsap?.killTweensOf(element)
  if (element instanceof HTMLElement) {
    element.style.removeProperty('opacity')
    element.style.removeProperty('transform')
    element.style.removeProperty('clip-path')
  }
}

function openMobile() {
  if (!dialog.value || dialog.value.open) return
  expanded.value = true
  dialog.value.showModal()
  field.value?.focus({ preventScroll: true })
  if (sheet.value) showPanel(sheet.value, () => {})
}

function close(immediate = false) {
  if (!dialog.value?.open) {
    expanded.value = false
    return
  }
  if (closing && !immediate) return

  const finish = () => {
    expanded.value = false
    dialog.value?.close()
    closing = false
    if (!immediate) trigger.value?.focus({ preventScroll: true })
  }

  if (immediate || !sheet.value) {
    if (sheet.value) resetPanel(sheet.value)
    finish()
  } else {
    closing = true
    hidePanel(sheet.value, finish)
  }
}

function clearQuery() {
  query.value = ''
  field.value?.focus()
}

function moveFocus(event: KeyboardEvent) {
  if (!expanded.value || event.isComposing) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    if (!isMobile.value) field.value?.focus()
    close()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const links = Array.from(sheet.value?.querySelectorAll<HTMLElement>('.search-content a') ?? [])
  if (!links.length) return
  const current = links.indexOf(document.activeElement as HTMLElement)
  const next = event.key === 'ArrowDown' ? (current + 1) % links.length : current - 1
  event.preventDefault()
  const target = next < 0 ? field.value : links[next]
  target?.focus()
}

function onOutside(event: PointerEvent) {
  if (!isMobile.value && !root.value?.contains(event.target as Node)) close()
}

function onFocusOut(event: FocusEvent) {
  if (!isMobile.value && event.relatedTarget && !root.value?.contains(event.relatedTarget as Node)) close()
}

function syncViewport() {
  const mobile = media?.matches ?? false
  if (mobile !== isMobile.value) close(true)
  isMobile.value = mobile
}

function syncKeyboard() {
  const viewport = window.visualViewport
  if (viewport && dialog.value) {
    dialog.value.style.setProperty('--search-height', `${viewport.height}px`)
    dialog.value.style.setProperty('--search-top', `${viewport.offsetTop}px`)
  }
}

onMounted(() => {
  if ($gsap && root.value) motion = $gsap.context(() => {}, root.value)
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  media = window.matchMedia('(max-width: 700px)')
  syncViewport()
  syncKeyboard()
  media.addEventListener('change', syncViewport)
  document.addEventListener('pointerdown', onOutside)
  window.visualViewport?.addEventListener('resize', syncKeyboard)
  window.visualViewport?.addEventListener('scroll', syncKeyboard)
})
onUnmounted(() => {
  close(true)
  motion?.revert()
  media?.removeEventListener('change', syncViewport)
  document.removeEventListener('pointerdown', onOutside)
  window.visualViewport?.removeEventListener('resize', syncKeyboard)
  window.visualViewport?.removeEventListener('scroll', syncKeyboard)
})
watch(() => route.fullPath, () => close(true))
watch(() => terms.value.length > 0, () => {
  if (expanded.value && resultsBody.value) animate(resultsBody.value, { opacity: .48, y: 4 }, {
    opacity: 1, y: 0, duration: .16, ease: 'power2.out',
  })
}, { flush: 'post' })
</script>

<template>
  <div ref="root" class="commerce-lookup" @focusout="onFocusOut">
    <button v-if="isMobile" ref="trigger" class="search-mobile-trigger" type="button" aria-haspopup="dialog" aria-controls="shop-search" :aria-label="t('search.open')" @click="openMobile">
      <Icon name="ph:magnifying-glass" aria-hidden="true" />
    </button>
    <dialog id="shop-search" ref="dialog" class="search-mobile" data-retail-surface="dark" :aria-label="t('search.title')" @cancel.prevent="close()" />
    <Teleport to="#shop-search" :disabled="!isMobile">
      <div ref="sheet" class="search-sheet-modern" data-retail-surface="dark" @keydown="moveFocus">
        <div class="search-input-row">
          <button v-if="isMobile" type="button" class="search-icon-button search-return" :aria-label="t('search.close')" @click="close()">
            <Icon name="ph:arrow-left" aria-hidden="true" />
          </button>
          <div class="search-control" role="search">
            <label class="sr-only" for="shop-search-query">{{ t('search.label') }}</label>
            <Icon name="ph:magnifying-glass" aria-hidden="true" />
            <input id="shop-search-query" ref="field" v-model="query" type="search" :placeholder="t('search.placeholder')" autocomplete="off" enterkeyhint="search" aria-controls="shop-search-content" @focus="expanded = true" @click="expanded = true" @input="expanded = true">
            <button v-if="query" type="button" class="search-icon-button search-clear" :aria-label="t('search.clear')" @click="clearQuery">
              <Icon name="ph:x" aria-hidden="true" />
            </button>
          </div>
        </div>
        <Transition :css="false" @enter="showPanel" @leave="hidePanel" @enter-cancelled="resetPanel" @leave-cancelled="resetPanel">
          <div v-show="isMobile || expanded" id="shop-search-content" class="search-content" :aria-label="t('search.title')" role="region">
            <div v-if="!terms.length" class="search-categories">
              <div class="search-section-heading">
                <p v-if="discovery.length">{{ t('modern.searchCategories') }}</p>
                <NuxtLink :to="storefront.collections" @click="close(true)">{{ t('navigation.allPieces') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></NuxtLink>
              </div>
              <ul v-if="discovery.length">
                <li v-for="category in discovery" :key="category.id">
                  <NuxtLink :to="categoryHref(category)" @click="close(true)">
                    <img v-if="isMobile && category.image" :src="category.image" alt="" width="30" height="25">
                    {{ category.name }}
                  </NuxtLink>
                </li>
              </ul>
            </div>
            <div ref="resultsBody">
              <p v-if="searchState === 'results'" class="search-status" role="status">{{ terms.length ? t('search.count', results.length) : t('shop.searchSuggestions') }}</p>
              <ul v-if="searchState === 'results'" class="search-results">
                <li v-for="{ piece, name, category } in (terms.length ? results : results.slice(0, 3))" :key="piece.id">
                  <NuxtLink class="search-result" :to="`${storefront.products}/${piece.slug}`" @click="close(true)">
                    <img :src="piece.images[0]" alt="" width="52" height="52" loading="lazy">
                    <span class="search-result-name">
                      <strong>{{ name }}</strong>
                      <span>{{ category }} <span class="search-price">{{ formatPrice(piece.price) }}</span></span>
                    </span>
                    <Icon name="ph:arrow-up-right" class="search-result-arrow" aria-hidden="true" />
                  </NuxtLink>
                </li>
              </ul>
              <ShopCatalogState v-else-if="searchState === 'loading'" state="loading" compact />
              <ShopCatalogState v-else :state="searchState" :has-categories="Boolean(discovery.length)" compact>
                <StreetButton v-if="searchState === 'failure'" size="small" @click="retrySearch">{{ t('catalogStates.failure.action') }}</StreetButton>
                <StreetButton v-else-if="searchState === 'search'" variant="secondary" size="small" @click="clearQuery">{{ t('search.clear') }}</StreetButton>
                <NuxtLink v-else :to="discovery.length ? storefront.collections : storefront.home" class="street-action" data-size="small" @click="close(true)">
                  {{ t(discovery.length ? 'catalogStates.catalog.action' : 'catalogStates.catalog.home') }}
                </NuxtLink>
              </ShopCatalogState>
            </div>
          </div>
        </Transition>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.commerce-lookup,.search-sheet-modern { position:relative; }
.search-mobile:not([open]) { display:none; }
.search-control { display:flex; align-items:center; gap:.55rem; width:100%; min-height:48px; padding-inline:.85rem; background:var(--street-surface); border:1px solid var(--street-border); border-radius:1.5rem; color:var(--street-text); }
.search-control:focus-within { border-color:var(--street-focus); }
.search-control > .iconify { flex:none; font-size:1.2rem; }
.search-control input { width:100%; min-width:0; min-height:46px; outline:none; font:inherit; font-size:.88rem; }
.search-control input::placeholder { color:var(--street-text-muted); }
.search-control input::-webkit-search-cancel-button { display:none; }
.search-mobile-trigger,.search-icon-button { display:grid; place-items:center; flex:none; width:44px; height:44px; border-radius:50%; font-size:1.25rem; }
.search-mobile-trigger:hover,.search-icon-button:hover { background:var(--street-surface-subtle,#2a2a2e); }
.search-clear { margin-inline-end:-.65rem; }
.search-content { position:absolute; z-index:2; inset:calc(100% + .6rem) 0 auto auto; width:min(31rem,calc(100vw - 2rem)); max-height:min(31rem,calc(100dvh - 8rem)); overflow:auto; overscroll-behavior:contain; border:1px solid var(--street-border); border-radius:1rem; padding:.9rem; background:var(--street-surface); color:var(--street-text); box-shadow:0 8px 24px #0003; scrollbar-width:thin; scrollbar-color:#696361 transparent; }
.search-section-heading { display:flex; align-items:center; justify-content:space-between; gap:.6rem; }
.search-section-heading p,.search-status { color:var(--street-text-muted); font:700 .78rem/1.4 var(--street-font-body); }
.search-status { margin:.2rem .15rem .45rem; }
.search-status:empty { display:none; }
.search-section-heading a { display:inline-flex; align-items:center; min-height:44px; gap:.3rem; color:var(--street-accent-ink); font-size:.76rem; font-weight:700; }
.search-section-heading a:hover { text-decoration:underline; }
.search-categories { margin:-.2rem 0 .95rem; }
.search-categories ul { display:flex; flex-wrap:wrap; gap:.35rem; }
.search-categories li > a { display:flex; align-items:center; gap:.4rem; min-height:44px; border-radius:.55rem; padding-inline:.65rem; background:var(--street-surface-subtle); font:650 .8rem/1.2 var(--street-font-body); }
.search-categories li > a img { width:30px; height:25px; object-fit:contain; }
.search-result { display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:center; gap:.75rem; min-height:62px; padding:.3rem .6rem .3rem .25rem; border-radius:.65rem; transition:background-color .15s ease; }
.search-result img { width:clamp(2.55rem,10vw,3.25rem); height:auto; aspect-ratio:1; object-fit:cover; border-radius:.45rem; }
.search-result-name { min-width:0; display:grid; gap:.24rem; font:.78rem/1.35 var(--street-font-body); color:var(--street-text-muted); }
.search-result-name strong { font-size:.94rem; font-weight:700; color:var(--street-text); overflow-wrap:break-word; }
.search-result-name > span { display:flex; align-items:baseline; flex-wrap:wrap; gap:.15rem .44rem; }
.search-price { color:var(--street-text); font-weight:750; font-variant-numeric:tabular-nums; white-space:nowrap; }
.search-price::before { content:''; display:inline-block; width:3px; height:3px; margin:0 .44rem .17rem 0; border-radius:50%; background:var(--street-accent); }
.search-result-arrow { color:var(--street-text-muted); transition:translate .15s ease; }
.search-result:is(:hover,:focus-visible),.search-categories li > a:is(:hover,:focus-visible) { background:var(--street-surface-subtle); color:var(--street-accent-ink); }
.search-result:is(:hover,:focus-visible) .search-result-arrow { translate:2px -2px; color:var(--street-accent-ink); }
.search-result:active,.search-categories li > a:active { background:var(--street-accent-soft); }
.search-content :focus-visible,.search-icon-button:focus-visible { outline:2px solid var(--street-focus); outline-offset:-2px; }
.search-mobile { position:fixed; inset:var(--search-top,0px) 0 auto; margin:0; width:100%; max-width:none; height:var(--search-height,100dvh); max-height:none; padding:0; background:var(--street-black); color:var(--street-text); }
.search-mobile[open] { display:block; }
.search-mobile::backdrop { background:var(--street-black); }
.search-mobile .search-sheet-modern { display:grid; grid-template-rows:auto minmax(0,1fr); height:100%; background:var(--street-black); }
.search-mobile .search-input-row { display:flex; align-items:center; gap:.35rem; padding:calc(.65rem + env(safe-area-inset-top)) max(.75rem,env(safe-area-inset-right)) .75rem max(.4rem,env(safe-area-inset-left)); border-bottom:1px solid var(--street-border); }
.search-mobile .search-input-row .search-control { min-height:50px; }
.search-mobile .search-control input { font-size:16px; }
.search-mobile .search-content { position:static; width:auto; max-height:none; overflow-y:auto; border:0; border-radius:0; box-shadow:none; background:transparent; padding:1rem max(.85rem,env(safe-area-inset-right)) calc(1rem + env(safe-area-inset-bottom)) max(.85rem,env(safe-area-inset-left)); }
.search-mobile .search-categories ul { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
.search-mobile .search-result { gap:.6rem; }
@media(prefers-reduced-motion:reduce) { .search-result,.search-result-arrow { transition:none; } .search-result:is(:hover,:focus-visible) .search-result-arrow { translate:none; } }
</style>
