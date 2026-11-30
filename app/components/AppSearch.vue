<script setup lang="ts">
import { pieces } from '~/data/lookbook'
import { storefront } from '~/data/storefront'

const emit = defineEmits<{ open: [] }>()
const { t, pieceName, formatPrice } = useShopText()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const field = useTemplateRef<HTMLInputElement>('field')
const query = ref('')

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
    piece.id,
  ].map(normalize)
  return {
    piece,
    name,
    category,
    searchText: [...phrases, ...phrases.map(phrase => phrase.replaceAll(' ', ''))].join(' '),
  }
}))
const results = computed(() => catalog.value.filter(entry => terms.value.every(term => entry.searchText.includes(term))))

function open() {
  query.value = ''
  emit('open')
  dialog.value?.showModal()
}

function clearQuery() {
  query.value = ''
  field.value?.focus()
}
</script>

<template>
  <button
    type="button"
    class="search-trigger"
    aria-haspopup="dialog"
    aria-controls="shop-search"
    :aria-label="t('search.open')"
    @click="open"
  >
    <Icon name="lucide:search" aria-hidden="true" />
  </button>

  <dialog
    id="shop-search"
    ref="dialog"
    class="shop-search"
    aria-labelledby="shop-search-title"
    @click.self="dialog?.close()"
    @keydown.esc.stop.prevent="dialog?.close()"
  >
    <div class="search-sheet">
      <div class="search-heading">
        <h2 id="shop-search-title">{{ t('search.title') }}</h2>
        <button type="button" class="search-close" :aria-label="t('search.close')" @click="dialog?.close()">
          <Icon name="lucide:x" aria-hidden="true" />
        </button>
      </div>
      <div class="search-field">
        <label for="shop-search-query" class="sr-only">{{ t('search.label') }}</label>
        <Icon name="lucide:search" aria-hidden="true" />
        <input id="shop-search-query" ref="field" v-model="query" type="search" :placeholder="t('search.placeholder')" autocomplete="off" autofocus>
        <button v-if="query" type="button" class="search-clear" :aria-label="t('search.clear')" @click="clearQuery">
          <Icon name="lucide:x" aria-hidden="true" />
        </button>
      </div>
      <div class="search-results">
        <p class="search-status" role="status">
          {{ query.trim() ? t('search.count', results.length) : t('search.browse') }}
        </p>
        <ul v-if="results.length">
          <li v-for="{ piece, name, category } in results" :key="piece.id">
            <NuxtLink
              class="search-result"
              :to="{ path: storefront.collections, hash: `#piece-${piece.id}` }"
              @click="dialog?.close()"
            >
              <img :src="`/images/${piece.id}.webp`" alt="" width="72" height="54" loading="lazy">
              <span class="search-result-name"><strong>{{ name }}</strong><span>{{ category }}</span></span>
              <span class="search-price">{{ formatPrice(piece.price) }}</span>
              <Icon name="lucide:arrow-up-right" class="search-result-arrow" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="search-empty">{{ t('search.empty') }}</p>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.search-trigger, .search-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  font-size: 1.15rem;
}
.search-trigger { border: 1px solid transparent; }
.search-trigger:hover { border-color: var(--color-rule-dark); }
.shop-search {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100dvh;
  max-width: none;
  max-height: none;
  padding: clamp(.75rem, 7vh, 5rem) max(.75rem, 4vw);
  color: var(--color-ink);
  background: transparent;
}
.shop-search::backdrop { background: rgba(10, 10, 11, .76); }
.search-sheet {
  display: flex;
  flex-direction: column;
  gap: .8rem;
  width: min(100%, 43rem);
  max-height: 100%;
  margin-inline: auto;
  padding: clamp(.75rem, 3vw, 2rem);
  background: var(--color-concrete);
  color-scheme: light;
}
.search-heading { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.search-heading h2 {
  font: clamp(1.55rem, 5.4vw, 3.4rem)/.95 var(--font-display);
  letter-spacing: -.075em;
  text-transform: uppercase;
}
.search-close { border: 1px solid var(--color-rule-light); }
.search-close:hover { border-color: currentColor; }
.search-field { display: flex; align-items: center; gap: .6rem; padding-inline: .75rem; border: 1px solid var(--color-rule-light); }
.search-field:focus-within { border-color: currentColor; }
.search-field .iconify { flex: none; }
.search-field input { width: 100%; min-width: 0; min-height: 48px; outline: none; }
.search-field input::-webkit-search-cancel-button { appearance: none; }
.search-clear { display: grid; flex: none; place-items: center; width: 44px; height: 44px; margin-right: -.5rem; }
.search-results { overflow: auto; overscroll-behavior: contain; }
.search-status { padding: .45rem .2rem .55rem; font-size: .875rem; }
.search-result {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: clamp(.5rem, 2vw, 1rem);
  padding: .45rem .2rem;
  border-top: 1px solid var(--color-rule-light);
}
.search-result:hover { background: var(--color-chalk); }
.search-result:focus-visible { outline-offset: -2px; }
.search-result img { width: clamp(2.65rem, 9vw, 4.5rem); height: auto; aspect-ratio: 4 / 3; object-fit: cover; }
.search-result-name { display: grid; gap: .15rem; line-height: 1.2; }
.search-result-name > span { font-size: .8rem; }
.search-price { font: .78rem/1.35 var(--font-mono); white-space: nowrap; }
.search-empty { padding: .8rem .2rem; border-top: 1px solid var(--color-rule-light); }

@media (max-width: 420px) {
  .search-result { grid-template-columns: auto minmax(0, 1fr) auto; }
  .search-result-arrow { display: none; }
}
</style>
