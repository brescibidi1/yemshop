<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieceMatchesCategory } from '~/composables/useShopCatalog'
import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'
import { homeCampaigns } from '~/data/home-campaigns'

const { t } = useShopText()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const route = useRoute()
const { data: categories, error: categoryError, status: categoryStatus } = await useShopCategories()
const { data: catalog } = await useShopCatalog()
const active = ref('all')
watch(() => route.fullPath, () => {
  if (route.query.selection === 'accessoires') active.value = 'accessories'
}, { immediate: true })
const accessoryKeys = new Set(['bags', 'caps', 'wallets'])
const universes = computed(() => [
  { id: 'all', label: t('navigation.allPieces'), path: storefront.collections },
  ...(categories.value ?? []).filter(category => category.previewKey === 'sneakers' || category.previewKey === 'shirts')
    .map(category => ({ id: category.previewKey!, label: category.name, path: categoryHref(category) })),
  ...(categories.value?.some(category => accessoryKeys.has(category.previewKey ?? ''))
    ? [{ id: 'accessories', label: t('modern.accessories'), path: storefront.collections }] : []),
])
watch(universes, items => {
  if (!items.some(item => item.id === active.value)) active.value = 'all'
})
const selection = computed(() => (catalog.value?.products ?? []).filter(piece => categories.value?.some(category => pieceMatchesCategory(piece, category)) && (active.value === 'all'
  || piece.category === active.value
  || (active.value === 'accessories' && accessoryKeys.has(piece.category)))).slice(0, 8))
const selectionLink = computed(() => universes.value.find(item => item.id === active.value)?.path ?? storefront.collections)
const steps = ['explore', 'compose', 'order'] as const
let context: gsap.Context | undefined

onMounted(() => {
  if (!root.value || !$gsap) return
  context = $gsap.context(() => {
    const media = $gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const journey = root.value?.querySelector('[data-order-scene]')
      if (journey) {
        const sequence = $gsap.timeline({
          defaults: { duration: .38, ease: 'power2.out' },
          scrollTrigger: { trigger: journey, start: 'top 86%', once: true },
        })
        sequence.from(journey.querySelector('[data-order-heading]'), { y: 12, opacity: .45 })
        journey.querySelectorAll('[data-order-step]').forEach((step, index) => {
          const start = .15 + index * .18
          sequence
            .from(step.querySelector('[data-order-art]'), { y: 14, opacity: .55 }, start)
            .from(step.querySelector('[data-order-number]'), { scale: .77, opacity: .55 }, start + .09)
          const connector = step.querySelector('[data-order-connector]')
          if (connector) sequence.from(connector, { scale: 0, duration: .28, transformOrigin: 'left top' }, start + .13)
        })
      }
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
    <RetailCampaign />
    <div class="street-container modern-stack">
      <section id="home-categories">
        <div class="modern-heading">
          <h2>{{ t('modern.categories') }}</h2>
          <StreetTextLink :to="storefront.collections + '#categories'" variant="quiet">{{ t('modern.allCategories') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></StreetTextLink>
        </div>
        <div v-if="categories?.length" class="modern-categories">
          <NuxtLink v-for="category in categories" :key="category.id" :to="categoryHref(category)">
            <img v-if="category.image" :src="category.image" alt="" width="1000" height="1000" loading="lazy">
            <span><strong>{{ category.name }}</strong><Icon name="ph:arrow-up-right" aria-hidden="true" /></span>
          </NuxtLink>
        </div>
        <p v-else-if="categoryStatus !== 'pending'" role="status">{{ t(categoryError ? 'publicCategories.unavailable' : 'publicCategories.empty') }}</p>
      </section>

      <section id="incontournables" class="scroll-mt-44">
        <div class="modern-heading modern-selection-head">
          <h2>{{ t('modern.essentials') }}</h2>
          <div class="modern-tabs" role="group" :aria-label="t('modern.essentials')">
            <button v-for="universe in universes" :key="universe.id" type="button" :aria-pressed="active === universe.id" @click="active = universe.id">{{ universe.label }}</button>
          </div>
          <StreetTextLink :to="selectionLink" variant="quiet">{{ t('modern.fullSelection') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></StreetTextLink>
        </div>
        <div v-if="selection.length" class="modern-products">
          <CatalogCard v-for="piece in selection" :key="piece.id" :piece="piece" show-cart />
        </div>
        <StreetEmptyState v-else icon="ph:shopping-bag" :title="t(categoryError ? 'publicCategories.unavailable' : 'collections.empty')" />
      </section>

      <section class="modern-lifestyle" data-retail-surface="dark">
        <div class="modern-lifestyle-copy">
          <h2>{{ t('modern.complete') }}<br><em>{{ t('modern.yourLook') }}</em></h2>
          <p>{{ t('modern.lifestyleCopy') }}</p>
          <NuxtLink class="modern-button" :to="storefront.collections + '#categories'">{{ t('modern.exploreLooks') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></NuxtLink>
        </div>
        <div class="modern-lifestyle-art" data-lifestyle-art aria-hidden="true">
          <img :src="homeCampaigns.lifestyle" alt="" width="1600" height="800" loading="lazy">
        </div>
      </section>

      <section id="comment-commander" class="modern-order" data-order-scene aria-labelledby="ordering-title">
        <div class="modern-order-heading" data-order-heading>
          <p>{{ t('modern.orderEyebrow') }}</p>
          <h2 id="ordering-title">{{ t('modern.orderTitle') }}</h2>
        </div>
        <ol>
          <li v-for="(step, index) in steps" :key="step" data-order-step>
            <div class="modern-step-art" data-order-art aria-hidden="true">
              <img :src="homeCampaigns[step].src" alt="" :width="homeCampaigns[step].width" :height="homeCampaigns[step].height" loading="lazy">
            </div>
            <div class="modern-step-text">
              <span data-order-number aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
              <div><h3>{{ t('modern.steps.' + step + '.title') }}</h3><p>{{ t('modern.steps.' + step + '.copy') }}</p></div>
            </div>
            <span v-if="index < steps.length - 1" class="modern-step-connector" data-order-connector aria-hidden="true"><Icon name="ph:arrow-right-bold" /></span>
          </li>
        </ol>
      </section>
      <section class="modern-reassurance" :aria-label="t('modern.reassurance')">
        <ul>
          <li><span class="reassurance-symbol"><WhatsAppLogo /></span><span>{{ t('modern.assurances.whatsapp') }}</span></li>
          <li><span class="reassurance-symbol"><Icon name="ph:headphones-duotone" aria-hidden="true" /></span><span>{{ t('modern.assurances.help') }}</span></li>
          <li><span class="reassurance-symbol"><Icon name="ph:package-duotone" aria-hidden="true" /></span><span>{{ t('modern.assurances.stock') }}</span></li>
        </ul>
      </section>
    </div>
  </main>
</template>
