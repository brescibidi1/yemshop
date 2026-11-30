<script setup lang="ts">
import { pieces } from '~/data/lookbook'
import { shopCategories, storefront } from '~/data/storefront'

definePageMeta({
  key: route => route.path,
  validate: (route) => !route.params.categorie || shopCategories.some(
    category => category.path === `${storefront.collections}/${route.params.categorie}`,
  ),
})

const { t } = useI18n()
const route = useRoute()
const root = useTemplateRef<HTMLElement>('root')
const { add } = useShopCart()

const category = computed(() => shopCategories.find(
  entry => entry.path === `${storefront.collections}/${route.params.categorie}`,
))
const title = computed(() => t(category.value?.label ?? 'collections.title'))
const description = computed(() => t(category.value
  ? `navigation.collectionDescriptions.${category.value.id}`
  : 'collections.description',
))
const selection = computed(() => category.value
  ? pieces.filter(piece => piece.category === category.value?.id)
  : pieces,
)

const seoTitle = computed(() => t('collections.seoTitle', { category: title.value }))
useSeoMeta({
  title: seoTitle,
  description,
  ogTitle: seoTitle,
  ogDescription: description,
  ogType: 'website',
})
useLookbookMotion(root)
</script>

<template>
  <main ref="root" class="collection-page">
    <div class="shell">
      <div class="collection-heading">
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>

      <nav class="collection-tabs" :aria-label="t('collections.navigation')">
        <ul>
          <li><NuxtLink :to="storefront.collections">{{ t('navigation.allPieces') }}</NuxtLink></li>
          <li v-for="entry in shopCategories" :key="entry.id">
            <NuxtLink :to="entry.path">{{ t(entry.label) }}</NuxtLink>
          </li>
        </ul>
      </nav>
    </div>

    <div class="collection-band">
      <div class="shell">
        <p class="collection-count technical">{{ t('collections.count', selection.length) }}</p>
        <div v-if="selection.length" class="collection-grid" :class="{ 'collection-grid-single': selection.length === 1 }">
          <LookbookPiece
            v-for="(piece, index) in selection"
            :key="piece.id"
            :piece="piece"
            :drift="index % 2 ? 30 : -22"
            heading="h2"
            @add="add"
          />
        </div>
        <p v-else class="collection-empty">{{ t('collections.empty') }}</p>
      </div>
    </div>
  </main>
</template>

<style scoped>
.collection-page {
  background: var(--color-ink);
  color: var(--color-chalk);
}
.collection-heading {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
  align-items: end;
  gap: clamp(1.15rem, 6vw, 7rem);
  padding-block: clamp(2.5rem, 6vw, 6.25rem) clamp(1.75rem, 4.25vw, 3.75rem);
}
.collection-heading h1 {
  font: clamp(3rem, 6.9vw, 8rem)/.88 var(--font-display);
  letter-spacing: -.085em;
  text-transform: uppercase;
}
.collection-heading p {
  max-width: 35ch;
  border-top: 1px solid var(--color-rule-dark);
  padding-top: .85rem;
  font-size: clamp(1rem, 1.45vw, 1.25rem);
  line-height: 1.4;
}
.collection-tabs ul {
  display: flex;
  flex-wrap: wrap;
  border-top: 1px solid var(--color-rule-dark);
}
.collection-tabs li {
  border-bottom: 1px solid var(--color-rule-dark);
  border-right: 1px solid var(--color-rule-dark);
}
.collection-tabs a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: .55rem clamp(.75rem, 2.2vw, 2rem);
  font-size: .95rem;
  font-weight: 700;
}
.collection-tabs a:hover {
  text-decoration: underline;
  text-underline-offset: .25em;
}
.collection-tabs a:focus-visible { outline-offset: -3px; }
.collection-tabs [aria-current="page"] {
  background: var(--color-concrete);
  color: var(--color-ink);
}
.collection-band {
  --rule: var(--color-rule-light);
  padding-block: clamp(1rem, 3vw, 2.25rem) clamp(3rem, 7vw, 7rem);
  background: var(--color-concrete);
  color: var(--color-ink);
  color-scheme: light;
}
.collection-band :deep(.buy-label) {
  mix-blend-mode: normal;
  color: var(--color-ink);
}
.collection-count {
  padding-bottom: .65rem;
  margin-bottom: clamp(1rem, 3vw, 2.5rem);
  border-bottom: 1px solid var(--rule);
}
.collection-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: start;
  gap: clamp(1.75rem, 4vw, 4rem) clamp(1rem, 3.2vw, 3.75rem);
}
.collection-grid > * { grid-column: span 6; }
.collection-grid > :nth-child(5n + 1) { grid-column: span 7; }
.collection-grid > :nth-child(5n + 2) { grid-column: span 5; margin-top: clamp(1rem, 6vw, 6rem); }
.collection-grid > :nth-child(5n + 3) { grid-column: span 4; margin-top: clamp(0rem, 2vw, 2rem); }
.collection-grid > :nth-child(5n + 4) { grid-column: span 3; margin-top: clamp(0rem, 5vw, 5rem); }
.collection-grid > :nth-child(5n + 5) { grid-column: span 5; }
.collection-grid-single > :only-child { grid-column: 1 / -1; margin-top: 0; }
.collection-grid-single :deep(.piece-body) {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: start;
  gap: clamp(1rem, 4vw, 4rem);
}
.collection-grid-single :deep(.piece-caption) {
  display: grid;
  border-top: 1px solid var(--rule);
}
.collection-grid-single :deep(.piece-media) { aspect-ratio: 1.55; }
.collection-empty { padding-block: 1rem 3rem; }

@media (max-width: 899px) {
  .collection-heading { grid-template-columns: 1fr; }
  .collection-heading h1 { font-size: clamp(2.65rem, 9vw, 5.5rem); }
  .collection-heading p { margin-left: 4%; }
  .collection-grid > :nth-child(n) { grid-column: 1 / span 11; margin-top: 0; }
  .collection-grid > :nth-child(2n) { grid-column: 2 / -1; }
  .collection-grid-single > :only-child { grid-column: 1 / -1; }
  .collection-grid-single :deep(.piece-body) { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .collection-tabs ul { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .collection-tabs li:nth-child(3n) { border-right: 0; }
  .collection-tabs a {
    justify-content: center;
    height: 100%;
    padding: .4rem .3rem;
    font-size: .83rem;
    text-align: center;
  }
}
</style>
