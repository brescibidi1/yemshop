<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieces } from '~/data/lookbook'
import { shopCategories, storefront } from '~/data/storefront'
import { homeCampaigns } from '~/data/home-campaigns'

const { t, pieceName } = useShopText()
const { add, openCart } = useShopCart()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const route = useRoute()
const active = ref('all')
watch(() => route.fullPath, () => {
  if (route.query.selection === 'accessoires') active.value = 'accessories'
}, { immediate: true })
const universes = [
  { id: 'all', label: 'navigation.allPieces', path: storefront.collections },
  { id: 'sneakers', label: 'categories.sneakers', path: shopCategories[0].path },
  { id: 'shirts', label: 'categories.shirts', path: shopCategories[2].path },
  { id: 'accessories', label: 'modern.accessories', path: storefront.collections },
] as const
const selection = computed(() => pieces.filter(piece => active.value === 'all'
  || piece.category === active.value
  || (active.value === 'accessories' && ['bags', 'caps', 'wallets'].includes(piece.category))).slice(0, 8))
const selectionLink = computed(() => universes.find(item => item.id === active.value)?.path ?? storefront.collections)
const steps = ['explore', 'compose', 'order'] as const
let context: gsap.Context | undefined

onMounted(() => {
  if (!root.value || !$gsap) return
  context = $gsap.context(() => {
    const media = $gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      root.value?.querySelectorAll('[data-order-art]').forEach((art, index) => {
        $gsap.fromTo(art, { scale: .94 }, {
          scale: 1, delay: index * .06, duration: .45, ease: 'power2.out',
          scrollTrigger: { trigger: art, start: 'top 88%', once: true },
        })
      })
      $gsap.fromTo('[data-lifestyle-art]', { scale: 1.025 }, {
        scale: 1, duration: .65, ease: 'power2.out',
        scrollTrigger: { trigger: '[data-lifestyle-art]', start: 'top 88%', once: true },
      })
    })
    return () => media.revert()
  }, root.value)
})
onUnmounted(() => context?.revert())
useSeoMeta({ title: () => t('seo.title'), description: () => t('seo.description') })
</script>

<template>
  <main ref="root" class="modern-home">
    <div class="street-container modern-stack">
      <div class="modern-double">
        <StreetSculpturalHero compact />
        <NuxtLink :to="shopCategories[4].path" class="modern-side">
          <h2>{{ t('modern.side') }}</h2>
          <img class="modern-side-art" :src="homeCampaigns.accessories" alt="" width="1536" height="1024">
          <span class="modern-round"><Icon name="ph:arrow-up-right" aria-hidden="true" /></span>
        </NuxtLink>
      </div>

      <section id="home-categories">
        <div class="modern-heading">
          <h2>{{ t('modern.categories') }}</h2>
          <StreetTextLink :to="storefront.collections + '#categories'" variant="quiet">{{ t('modern.allCategories') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></StreetTextLink>
        </div>
        <div class="modern-categories">
          <NuxtLink v-for="category in shopCategories" :key="category.id" :to="category.path">
            <img :src="homeCampaigns[category.id]" alt="" width="1000" height="1000" loading="lazy">
            <strong>{{ t(category.label) }}</strong>
          </NuxtLink>
        </div>
      </section>

      <section id="incontournables" class="scroll-mt-44">
        <div class="modern-heading modern-selection-head">
          <h2>{{ t('modern.essentials') }}</h2>
          <div class="modern-tabs" role="group" :aria-label="t('modern.essentials')">
            <button v-for="universe in universes" :key="universe.id" type="button" :aria-pressed="active === universe.id" @click="active = universe.id">{{ t(universe.label) }}</button>
          </div>
          <StreetTextLink :to="selectionLink" variant="quiet">{{ t('modern.fullSelection') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></StreetTextLink>
        </div>
        <div v-if="selection.length" class="modern-products">
          <article v-for="piece in selection" :key="piece.id" class="modern-product">
            <NuxtLink :to="storefront.products + '/' + piece.slug" class="modern-product-link">
              <img :src="piece.images[0]" :alt="t(`pieces.${piece.id}.imageAlt`)" width="512" height="512" loading="lazy">
              <div><span>{{ t(`categories.${piece.category}`) }}</span><h3>{{ pieceName(piece) }}</h3></div>
            </NuxtLink>
            <div class="modern-product-bottom">
              <StreetPriceDisplay :amount="piece.price" />
              <NuxtLink v-if="piece.sizes.length" :to="storefront.products + '/' + piece.slug" class="modern-product-action" :aria-label="t('modern.chooseOptions', { name: pieceName(piece) })">
                <Icon name="ph:shopping-cart-bold" aria-hidden="true" />
              </NuxtLink>
              <button v-else type="button" class="modern-product-action" :aria-label="t('product.addLabel', { name: pieceName(piece) })" @click="add(piece, ''); openCart()">
                <Icon name="ph:shopping-cart-bold" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
        <StreetEmptyState v-else icon="ph:shopping-bag" :title="t('collections.empty')" />
      </section>

      <section class="modern-lifestyle">
        <div class="modern-lifestyle-copy">
          <h2>{{ t('modern.complete') }}<br><em>{{ t('modern.yourLook') }}</em></h2>
          <p>{{ t('modern.lifestyleCopy') }}</p>
          <NuxtLink class="modern-button" :to="storefront.collections + '#categories'">{{ t('modern.exploreLooks') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></NuxtLink>
        </div>
        <div class="modern-lifestyle-art" data-lifestyle-art aria-hidden="true">
          <img :src="homeCampaigns.lifestyle" alt="" width="1600" height="800" loading="lazy">
        </div>
      </section>

      <section id="comment-commander" class="modern-order" data-order-scene>
        <h2>{{ t('modern.orderTitle') }}</h2>
        <ol>
          <li v-for="(step, index) in steps" :key="step">
            <div class="modern-step-art" :data-step="step" data-order-art aria-hidden="true">
              <img :src="homeCampaigns[step].src" alt="" :width="homeCampaigns[step].width" :height="homeCampaigns[step].height" loading="lazy">
            </div>
            <div class="modern-step-text"><span aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span><div><h3>{{ t('modern.steps.' + step + '.title') }}</h3><p>{{ t('modern.steps.' + step + '.copy') }}</p></div></div>
          </li>
        </ol>
      </section>
      <section class="modern-reassurance" :aria-label="t('modern.reassurance')">
        <ul>
          <li><WhatsAppLogo /><span>{{ t('modern.assurances.whatsapp') }}</span></li>
          <li><Icon name="ph:headphones-duotone" aria-hidden="true" /><span>{{ t('modern.assurances.help') }}</span></li>
          <li><Icon name="ph:package-duotone" aria-hidden="true" /><span>{{ t('modern.assurances.stock') }}</span></li>
        </ul>
      </section>
    </div>
  </main>
</template>
