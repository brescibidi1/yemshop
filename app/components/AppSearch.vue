<script setup lang="ts">
import { pieces } from '~/data/lookbook'
import { shopCategories, storefront } from '~/data/storefront'

const { t, pieceName, formatPrice } = useShopText()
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
const catalog = computed(() => pieces.map(piece => {
  const name = pieceName(piece)
  const category = t(`categories.${piece.category}`)
  const phrases = [
    name,
    category,
    t(`pieces.${piece.id}.description`),
    t(`pieces.${piece.id}.imageAlt`),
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


function openMobile() {
  expanded.value = true
  dialog.value?.showModal()
  field.value?.focus()
}

function close() {
  expanded.value = false
  dialog.value?.close()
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
  if (mobile !== isMobile.value) close()
  isMobile.value = mobile
}

function syncKeyboard() {
  const viewport = window.visualViewport
  if (viewport) dialog.value?.style.setProperty('--search-height', `${viewport.height}px`)
}

onMounted(() => {
  media = window.matchMedia('(max-width: 700px)')
  syncViewport()
  syncKeyboard()
  media.addEventListener('change', syncViewport)
  document.addEventListener('pointerdown', onOutside)
  window.visualViewport?.addEventListener('resize', syncKeyboard)
})
onUnmounted(() => {
  close()
  media?.removeEventListener('change', syncViewport)
  document.removeEventListener('pointerdown', onOutside)
  window.visualViewport?.removeEventListener('resize', syncKeyboard)
})
watch(() => route.fullPath, close)
</script>

<template>
  <div ref="root" class="commerce-lookup" @focusout="onFocusOut">
    <button v-if="isMobile" class="search-mobile-trigger search-control" type="button" aria-haspopup="dialog" aria-controls="shop-search" :aria-label="t('search.open')" @click="openMobile">
      <Icon name="ph:magnifying-glass" aria-hidden="true" />
      <span>{{ t('search.placeholder') }}</span>
    </button>
    <dialog id="shop-search" ref="dialog" class="search-mobile" :aria-label="t('search.title')" @close="expanded = false" @cancel.prevent="close" />
    <Teleport to="#shop-search" :disabled="!isMobile">
      <div ref="sheet" class="search-sheet-modern" @keydown="moveFocus">
        <div class="search-input-row">
          <button v-if="isMobile" type="button" class="search-icon-button search-return" :aria-label="t('search.close')" @click="close">
            <Icon name="ph:arrow-left" aria-hidden="true" />
          </button>
          <div class="search-control">
            <label class="sr-only" for="shop-search-query">{{ t('search.label') }}</label>
            <Icon name="ph:magnifying-glass" aria-hidden="true" />
            <input id="shop-search-query" ref="field" v-model="query" type="search" :placeholder="t('search.placeholder')" autocomplete="off" aria-controls="shop-search-content" @focus="expanded = true" @click="expanded = true" @input="expanded = true">
            <button v-if="query" type="button" class="search-icon-button search-clear" :aria-label="t('search.clear')" @click="clearQuery">
              <Icon name="ph:x-bold" aria-hidden="true" />
            </button>
          </div>
        </div>
        <Transition name="search-panel">
          <div v-show="expanded" id="shop-search-content" class="search-content" :aria-label="t('search.title')" role="region">
            <div v-if="!terms.length" class="search-categories">
              <p>{{ t('modern.searchCategories') }}</p>
              <ul>
                <li v-for="category in shopCategories" :key="category.id">
                  <NuxtLink :to="category.path" @click="close">{{ t(category.label) }}</NuxtLink>
                </li>
              </ul>
            </div>
            <p class="search-status" :role="terms.length ? 'status' : undefined">
              {{ terms.length ? t('search.count', results.length) : t('shop.searchSuggestions') }}
            </p>
            <ul v-if="results.length">
              <li v-for="{ piece, name, category } in (terms.length ? results : results.slice(0, 3))" :key="piece.id">
                <NuxtLink class="search-result" :to="`${storefront.products}/${piece.slug}`" @click="close">
                  <img :src="piece.images[0]" alt="" width="56" height="56" loading="lazy">
                  <span class="search-result-name"><strong>{{ name }}</strong><span>{{ category }}</span></span>
                  <span class="search-price">{{ formatPrice(piece.price) }}</span>
                </NuxtLink>
              </li>
            </ul>
            <div v-else class="search-empty">
              <Icon name="ph:magnifying-glass-minus" aria-hidden="true" />
              <p>{{ t('search.empty') }}</p>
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
.search-control { display:flex; align-items:center; gap:.65rem; width:100%; min-height:48px; padding-inline:.9rem; background:#f9f9f9; border:1px solid #aaa; border-radius:1.5rem; text-align:start; }
.search-control:focus-within { border-color:var(--street-focus); box-shadow:0 0 0 1px var(--street-focus); }
.search-control > .iconify { flex:none; font-size:1.2rem; }
.search-control input,.search-control > span:not(.iconify) { min-width:0; flex:1; font:inherit; font-size:.94rem; }
.search-control input { min-height:46px; outline:none; }
.search-control input::-webkit-search-cancel-button { display:none; }
.search-control > span:not(.iconify) { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; color:#6b6b6b; }
.search-icon-button { display:grid; place-items:center; flex:none; width:44px; height:44px; border-radius:50%; font-size:1.25rem; }
.search-icon-button:hover { background:#eee; }
.search-clear { margin-inline-end:-.65rem; }
.search-content { position:absolute; z-index:2; inset:calc(100% + .5rem) 0 auto; max-height:min(62dvh,32rem); overflow:auto; overscroll-behavior:contain; border:1px solid #eaeaea; border-radius:12px; padding:1rem; background:white; color:#181818; box-shadow:0 12px 32px #18181820; }
.search-status,.search-categories p { color:#555; font-size:.85rem; font-weight:680; margin-block:0 .55rem; }
.search-categories { margin-bottom:1.15rem; }
.search-categories ul { display:flex; flex-wrap:wrap; gap:.35rem; }
.search-categories a { display:flex; align-items:center; min-height:44px; border-radius:8px; padding-inline:.65rem; background:#f5f5f5; font-size:.85rem; }
.search-categories a:hover,.search-result:hover { background:#eee; }
.search-result { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:.65rem; align-items:center; padding:.45rem .25rem; border-top:1px solid #eaeaea; border-radius:4px; }
.search-result img { width:clamp(2.5rem,8vw,3.5rem); aspect-ratio:1; object-fit:cover; border-radius:6px; }
.search-result-name { display:grid; gap:.15rem; font-size:.9rem; overflow-wrap:anywhere; line-height:1.2; }
.search-result-name > span,.search-price { font-size:.8rem; }
.search-result-name > span { color:#6b6b6b; }
.search-price { font-weight:680; font-variant-numeric:tabular-nums; white-space:nowrap; }
.search-empty { padding:2rem .5rem; display:grid; justify-items:center; gap:.6rem; text-align:center; }
.search-empty .iconify { font-size:1.6rem; }
.search-panel-enter-active,.search-panel-leave-active { transition:opacity .16s ease, transform .16s ease; }
.search-panel-enter-from,.search-panel-leave-to { opacity:0; transform:translateY(-4px); }
.search-mobile { position:fixed; inset:0; margin:0; width:100%; max-width:none; height:var(--search-height,100dvh); max-height:none; padding:0; background:white; color:#181818; }
.search-mobile[open] { display:block; }
.search-mobile .search-sheet-modern { display:grid; grid-template-rows:auto minmax(0,1fr); height:100%; }
.search-mobile .search-input-row { display:flex; align-items:center; gap:.35rem; padding:calc(.6rem + env(safe-area-inset-top)) max(.75rem,env(safe-area-inset-right)) .65rem max(.35rem,env(safe-area-inset-left)); border-bottom:1px solid #eaeaea; }
.search-mobile .search-control input { font-size:16px; }
.search-mobile .search-content { position:static; max-height:none; border:0; border-radius:0; box-shadow:none; padding-bottom:calc(1rem + env(safe-area-inset-bottom)); }
@media(prefers-reduced-motion:reduce) {
  .search-panel-enter-active,.search-panel-leave-active { transition:none; }
}
</style>
