<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieces } from '~/data/lookbook'
import { storefront } from '~/data/storefront'
import { exampleCategories } from './example-categories'
import { streetMotion } from '~/data/street-motion'

definePageMeta({ layout: false })

const { t, pieceName } = useShopText()
useHead({ title: t('foundation.title') + ' — SneakLab', htmlAttrs: { lang: 'fr-BJ' } })
useSeoMeta({ robots: 'noindex, nofollow' })

const root = useTemplateRef<HTMLElement>('root')
const saveCue = useTemplateRef<HTMLElement>('saveCue')
const motionFrame = useTemplateRef<HTMLElement>('motionFrame')
const motionPhoto = useTemplateRef<HTMLElement>('motionPhoto')
const sections = ['foundations', 'commerce', 'controls', 'motion'] as const
const palette = ['cream', 'black', 'orange', 'burnt', 'sand', 'white', 'stone', 'soft-border'] as const
const typography = ['display', 'h1', 'h2', 'h3', 'h4', 'body-large', 'body', 'body-small', 'caption', 'label'] as const
const spacing = ['.25', '.5', '.75', '1', '1.5', '2', '3', '4', '6']
const tones = ['success', 'error', 'warning', 'info'] as const
const availability = ['available', 'limited', 'unavailable', 'confirm'] as const
const examples = [pieces[0]!, pieces[1]!]
const productVariants = ['standard', 'compact', 'featured', 'editorial'] as const
const productExamples = productVariants.map((variant, index) => ({ variant, piece: examples[index % examples.length]! }))
const categories = [exampleCategories[0], exampleCategories[4]]
const categoryIcons = ['ph:sneaker', 'ph:sparkle', 'ph:t-shirt', 'ph:tag', 'ph:shopping-bag']
const options = computed(() => exampleCategories.map((category, index) => ({
  value: category.id,
  label: t(category.label),
  description: t('navigation.collectionDescriptions.' + category.id),
  icon: categoryIcons[index],
  disabled: category.id === 'caps',
})))
const sizes = examples[0].sizes.map(value => ({ value, disabled: value === '43' }))
const filter = ref('')
const email = ref('')
const invalid = ref('bonjour')
const category = ref('')
const searchableCategory = ref('sneakers')
const price = ref('')
const phone = ref('')
const checked = ref(false)
const deliveryChoice = ref('baskets')
const size = ref('40')
const requiredSize = ref('')
const quantity = ref(1)
const maxQuantity = ref(5)
const disabledQuantity = ref(2)
const dialog = ref(false)
const drawer = ref(false)
const loading = ref(false)
const saved = ref(false)
const { $gsap } = useNuxtApp()
let actionTimer: ReturnType<typeof setTimeout> | undefined
let context: gsap.Context | undefined
let replay: (() => void) | undefined
let press: (() => void) | undefined

function runAction() {
  if (loading.value) return
  press?.()
  loading.value = true
  saved.value = false
  actionTimer = setTimeout(() => {
    loading.value = false
    saved.value = true
    actionTimer = undefined
  }, 900)
}

onMounted(() => {
  const element = root.value
  const cue = saveCue.value
  const frame = motionFrame.value
  const photo = motionPhoto.value
  if (!element || !cue || !frame || !photo) return

  context = $gsap.context(() => {
    const media = $gsap.matchMedia(element)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const enter = $gsap.fromTo(frame, { y: streetMotion.distance.entrance }, {
        y: 0,
        duration: streetMotion.duration.entrance,
        ease: streetMotion.ease.entrance,
        immediateRender: false,
        paused: true,
      })
      const tap = $gsap.fromTo(cue, { scale: .98 }, {
        scale: 1,
        duration: streetMotion.duration.micro,
        ease: streetMotion.ease.standard,
        immediateRender: false,
        paused: true,
      })
      $gsap.fromTo(photo, { y: -streetMotion.distance.parallax }, {
        y: streetMotion.distance.parallax,
        ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: .4 },
      })
      replay = () => enter.restart()
      press = () => tap.restart()
      return () => {
        replay = undefined
        press = undefined
      }
    })
    return () => media.revert()
  }, element)
})
onUnmounted(() => {
  context?.revert()
  clearTimeout(actionTimer)
})
</script>

<template>
  <div ref="root" class="street-objects foundation">
    <header class="foundation-bar">
      <div class="street-container bar-content">
        <span class="street-h4">{{ t('brand') }}</span>
        <nav :aria-label="t('foundation.navigation')">
          <a v-for="section in sections" :key="section" :href="'#' + section">{{ t('foundation.sections.' + section) }}</a>
          <NuxtLink to="/__street-objects/hero">{{ t('sculpturalHero.preview.title') }}</NuxtLink>
        </nav>
      </div>
    </header>

    <main>
      <section class="street-container foundation-intro">
        <div class="intro-copy">
          <p class="street-label intro-label">{{ t('foundation.eyebrow') }}</p>
          <h1 class="street-display">{{ t('foundation.title') }}</h1>
          <p class="street-body-large">{{ t('foundation.intro') }}</p>
          <a class="intro-link street-label" href="#commerce">{{ t('foundation.explore') }} <Icon name="ph:arrow-down" class="street-icon street-icon-small" aria-hidden="true" /></a>
        </div>
        <figure class="intro-media">
          <img :src="'/images/' + examples[0].id + '.webp'" :alt="t('pieces.' + examples[0].id + '.imageAlt')" width="512" height="512" fetchpriority="high">
        </figure>
      </section>

      <section id="foundations" class="foundation-section foundation-surface">
        <div class="street-container">
          <h2 class="street-h2">{{ t('foundation.sections.foundations') }}</h2>
          <div class="specimen palette-block">
            <h3 class="street-h4">{{ t('foundation.palette') }}</h3>
            <ul class="swatches">
              <li v-for="color in palette" :key="color">
                <div class="swatch" :style="{ backgroundColor: 'var(--street-' + color + ')' }" />
                <strong>{{ t('foundation.colors.' + color) }}</strong>
                <span class="street-caption street-muted">{{ { cream: '#F4F0E8', black: '#231F20', orange: '#E85D26', burnt: '#B83B12', sand: '#D8CBB8', white: '#FFFFFF', stone: '#756D65', 'soft-border': '#E2DCD2' }[color] }}</span>
              </li>
            </ul>
          </div>

          <div class="specimen foundation-measures">
            <div>
              <h3 class="street-h4">{{ t('foundation.type') }}</h3>
              <ul class="type-specimens">
                <li v-for="style in typography" :key="style">
                  <span class="street-caption street-muted">{{ t('foundation.typeNames.' + style) }}</span>
                  <span :class="'street-' + style">{{ t('foundation.typeSample') }}</span>
                </li>
              </ul>
            </div>
            <div>
              <h3 class="street-h4">{{ t('foundation.spacing') }}</h3>
              <ul class="spacing">
                <li v-for="(value, index) in spacing" :key="value">
                  <span aria-hidden="true" :style="{ width: 'var(--street-space-' + (index + 1) + ')' }" />
                  <span class="street-caption">{{ value }} rem</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="commerce" class="foundation-section street-container">
        <h2 class="street-h2">{{ t('foundation.sections.commerce') }}</h2>
        <div class="specimen product-specimen">
          <div v-for="({ variant, piece }, index) in productExamples" :key="variant" class="specimen-stack product-example">
            <h3 class="street-h4">{{ t('foundation.refinement.products.' + variant) }}</h3>
            <StreetProductCard
              :variant="variant"
              :name="pieceName(piece)"
              :amount="piece.price"
              :image="'/images/' + piece.id + '.webp'"
              :image-alt="t('pieces.' + piece.id + '.imageAlt')"
              :category="t('categories.' + piece.category)"
              :badge="index === 0 ? t('foundation.badges.selection') : undefined"
              :to="storefront.products + '/' + piece.slug"
              external
              :action="t('foundation.productAction')"
            >
              <template v-if="variant === 'standard' || variant === 'featured'" #availability>
                <StreetAvailabilityIndicator :state="variant === 'standard' ? 'available' : 'confirm'" />
              </template>
            </StreetProductCard>
          </div>
        </div>
        <div class="specimen categories-showcase">
          <h3 class="street-h4">{{ t('foundation.categoryCards') }}</h3>
          <div class="category-specimens">
            <h4 class="street-label">{{ t('foundation.refinement.categoryStandard') }}</h4>
            <StreetCategoryCard
              v-for="(entry, index) in categories"
              :key="entry.id"
              :name="t(entry.label)"
              :description="t('navigation.collectionDescriptions.' + entry.id)"
              :image="index === 0 ? '/images/TRK-01-detail.webp' : '/images/UTL-05.webp'"
              :to="entry.path"
            />
          </div>
          <div class="category-specimens">
            <h4 class="street-label">{{ t('foundation.refinement.categoryExpressive') }}</h4>
            <StreetCategoryCard
              variant="expressive"
              tone="accent"
              motion
              :name="t(categories[0].label)"
              :description="t('foundation.refinement.categoryCopy')"
              :to="categories[0].path"
              :placeholder="t('foundation.refinement.transparentPlaceholder')"
            />
          </div>
        </div>
        <div class="specimen commerce-details">
          <div>
            <h3 class="street-h4">{{ t('foundation.badgesTitle') }}</h3>
            <div class="examples-row">
              <StreetProductBadge>{{ t('foundation.badges.classic') }}</StreetProductBadge>
              <StreetProductBadge tone="accent">{{ t('foundation.badges.selection') }}</StreetProductBadge>
              <StreetProductBadge tone="success">{{ t('foundation.availability.available') }}</StreetProductBadge>
              <StreetProductBadge tone="warning">{{ t('foundation.availability.limited') }}</StreetProductBadge>
            </div>
          </div>
          <div>
            <h3 class="street-h4">{{ t('foundation.availabilityTitle') }}</h3>
            <div class="examples-row">
              <StreetAvailabilityIndicator v-for="state in availability" :key="state" :state="state" />
            </div>
          </div>
        </div>
      </section>

      <section id="controls" class="foundation-section foundation-surface">
        <div class="street-container">
          <h2 class="street-h2">{{ t('foundation.sections.controls') }}</h2>
          <div class="specimen">
            <h3 class="street-h4">{{ t('foundation.actions') }}</h3>
            <div class="examples-row">
              <span ref="saveCue"><StreetButton icon="ph:check-bold" :loading="loading" @click="runAction">{{ t(loading ? 'foundation.actionsDemo.loading' : 'foundation.actionsDemo.save') }}</StreetButton></span>
              <StreetButton variant="secondary" @click="dialog = true">{{ t('foundation.actionsDemo.details') }}</StreetButton>
              <StreetButton variant="outline" size="small" @click="drawer = true">{{ t('foundation.refinement.buttons.outline') }}</StreetButton>
              <StreetButton variant="ghost" @click="drawer = true">{{ t('foundation.actionsDemo.selection') }}</StreetButton>
              <StreetButton variant="accent" size="large" @click="dialog = true">{{ t('foundation.refinement.buttons.accent') }}</StreetButton>
              <StreetButton variant="destructive" icon="ph:trash" @click="dialog = true">{{ t('foundation.refinement.buttons.destructive') }}</StreetButton>
              <StreetButton disabled>{{ t('foundation.actionsDemo.disabled') }}</StreetButton>
              <StreetIconButton variant="secondary" icon="ph:info" :label="t('foundation.actionsDemo.details')" @click="dialog = true" />
              <StreetTextLink to="#commerce">{{ t('foundation.explore') }}</StreetTextLink>
            </div>
            <StreetInlineFeedback v-if="saved" tone="success" class="action-result">{{ t('foundation.actionsDemo.saved') }}</StreetInlineFeedback>
          </div>

          <div class="specimen street-commercial-grid form-specimens">
            <div class="specimen-stack">
              <h3 class="street-h4">{{ t('foundation.inputs') }}</h3>
              <StreetSearchInput v-model="filter" :label="t('foundation.fields.search')" :placeholder="t('search.placeholder')" />
              <StreetTextInput v-model="email" type="email" autocomplete="email" :label="t('foundation.fields.email')" :hint="t('foundation.fields.emailHint')" />
              <StreetTextInput v-model="invalid" type="email" :label="t('foundation.fields.invalid')" :error="invalid.includes('@') ? undefined : t('foundation.fields.emailError')" />
              <StreetTextInput disabled :label="t('foundation.fields.disabled')" :placeholder="t('foundation.actionsDemo.disabled')" />
              <StreetTextInput v-model="phone" type="tel" autocomplete="tel-national" prefix="+229" icon="ph:phone" :label="t('foundation.refinement.phone')" placeholder="01 00 00 00 00" />
              <StreetTextInput v-model="price" inputmode="numeric" suffix="FCFA" :label="t('foundation.refinement.price')" placeholder="24 500" />
            </div>
            <div class="specimen-stack">
              <h3 class="street-h4">{{ t('foundation.selection') }}</h3>
              <StreetCheckbox v-model="checked" :label="t('foundation.fields.checkbox')" />
              <fieldset>
                <legend class="street-label">{{ t('foundation.fields.preferred') }}</legend>
                <div class="examples-row choice-row">
                  <StreetRadio v-model="deliveryChoice" name="foundation-preferred" option="baskets" :label="t('categories.sneakers')" />
                  <StreetRadio v-model="deliveryChoice" name="foundation-preferred" option="escarpins" :label="t('categories.heels')" />
                  <StreetRadio v-model="deliveryChoice" name="foundation-preferred" option="sacoches" disabled :label="t('categories.bags')" />
                </div>
              </fieldset>
              <StreetSizeSelector v-model="size" :label="t('product.shoeSize')" :options="sizes" />
              <StreetSizeSelector v-model="requiredSize" required :label="t('foundation.refinement.requiredSize')" :options="sizes.slice(0, 3)" :error="requiredSize ? undefined : t('foundation.refinement.sizeError')" />
              <div class="quantity-examples">
                <StreetQuantityStepper v-model="quantity" :label="t('foundation.refinement.quantityMin')" :max="5" />
                <StreetQuantityStepper v-model="maxQuantity" :label="t('foundation.refinement.quantityMax')" :max="5" />
                <StreetQuantityStepper v-model="disabledQuantity" :label="t('foundation.refinement.quantityDisabled')" disabled :max="5" />
              </div>
            </div>
          </div>

          <div class="specimen">
            <h3 class="street-h4">{{ t('foundation.refinement.selects') }}</h3>
            <div class="select-specimens street-commercial-grid">
              <StreetSelect v-model="category" :label="t('foundation.fields.category')" :options="options" :placeholder="t('foundation.fields.categoryPlaceholder')" :hint="t('foundation.refinement.selectHint')" />
              <StreetSelect v-model="searchableCategory" searchable :label="t('foundation.refinement.searchable')" :options="options" :hint="t('foundation.refinement.searchableHint')" />
              <StreetSelect disabled :label="t('foundation.refinement.disabledSelect')" :options="options" />
              <StreetSelect :label="t('foundation.refinement.requiredSelect')" :options="options" :error="t('foundation.refinement.selectError')" />
            </div>
          </div>

          <div class="specimen">
            <h3 class="street-h4">{{ t('foundation.feedback') }}</h3>
            <div class="street-commercial-grid feedback-specimens">
              <StreetInlineFeedback v-for="tone in tones" :key="tone" :tone="tone">{{ t('foundation.feedbackDemo.' + tone) }}</StreetInlineFeedback>
            </div>
            <div class="street-commercial-grid empty-specimens">
              <StreetEmptyState icon="ph:magnifying-glass" :title="t('foundation.emptyTitle')" :description="t('search.empty')">
                <StreetTextLink to="#commerce">{{ t('foundation.explore') }}</StreetTextLink>
              </StreetEmptyState>
              <StreetEmptyState variant="illustrated" :title="t('cart.empty')" :description="t('foundation.refinement.emptyCopy')" :placeholder="t('foundation.refinement.illustrationPlaceholder')">
                <StreetTextLink to="#commerce">{{ t('foundation.explore') }}</StreetTextLink>
              </StreetEmptyState>
              <div class="skeleton-example">
                <span class="street-label">{{ t('foundation.skeleton') }}</span>
                <StreetSkeleton shape="media" style="--street-skeleton-ratio: 5 / 1" />
                <StreetSkeleton />
                <StreetSkeleton shape="control" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="motion" class="foundation-section street-container motion-section">
        <div class="specimen-stack">
          <h2 class="street-h2">{{ t('foundation.sections.motion') }}</h2>
          <p>{{ t('foundation.motion.copy') }}</p>
          <div class="examples-row">
            <StreetButton icon="ph:play" @click="replay?.()">{{ t('foundation.motion.replay') }}</StreetButton>
            <StreetButton variant="secondary" @click="dialog = true">{{ t('foundation.motion.dialog') }}</StreetButton>
            <StreetButton variant="secondary" @click="drawer = true">{{ t('foundation.motion.drawer') }}</StreetButton>
          </div>
        </div>
        <figure ref="motionFrame" class="motion-frame">
          <div ref="motionPhoto"><img src="/images/TRK-01-detail.webp" :alt="t('foundation.motion.imageAlt')" width="512" height="512" loading="lazy"></div>
        </figure>
      </section>
    </main>

    <StreetDialog v-model="dialog" :title="t('foundation.overlay.dialogTitle')" :description="t('foundation.overlay.dialogCopy')">
      <template #actions><StreetButton @click="dialog = false">{{ t('foundation.controls.close') }}</StreetButton></template>
    </StreetDialog>
    <StreetDrawer v-model="drawer" :title="t('foundation.overlay.drawerTitle')" :description="t('foundation.overlay.drawerCopy')">
      <StreetQuantityStepper v-model="quantity" :label="t('foundation.fields.quantity')" :max="5" />
      <template #actions><StreetButton @click="drawer = false">{{ t('foundation.controls.close') }}</StreetButton></template>
    </StreetDrawer>
  </div>
</template>

<style scoped>
.foundation-bar { border-bottom: var(--street-line) solid var(--street-border); }
.bar-content { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--street-space-2) var(--street-space-5); padding-block: var(--street-space-3); }
.bar-content nav { display: flex; flex-wrap: wrap; column-gap: var(--street-space-4); }
.bar-content nav a { display: inline-flex; align-items: center; min-height: var(--street-control-height); font-size: var(--street-type-small); }
.bar-content nav a:hover { text-decoration: underline; text-underline-offset: .2em; }
.foundation-intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.16fr);
  align-items: center;
  gap: clamp(1.5rem, 6vw, 6rem);
  padding-block: var(--street-section-space);
}
.intro-copy { display: grid; align-content: center; gap: var(--street-space-4); max-width: 37rem; }
.intro-label { color: var(--street-accent-ink); }
.intro-copy p:not(.intro-label) { max-width: 42ch; }
.intro-link { display: inline-flex; align-items: center; gap: var(--street-space-2); justify-self: start; min-height: var(--street-control-height); text-decoration: underline; text-underline-offset: .22em; }
.intro-media { padding: clamp(.8rem, 3vw, 2.75rem) clamp(.8rem, 3vw, 2.75rem) 0 0; background: var(--street-accent); border-radius: var(--street-radius-media) var(--street-radius-media) var(--street-radius-media) 0; }
.intro-media img { width: 100%; height: auto; aspect-ratio: 1.65; object-fit: cover; }
.foundation-section { padding-block: var(--street-section-space); scroll-margin-top: var(--street-space-4); }
.foundation-surface { background: var(--street-surface); }
.specimen { margin-top: var(--street-space-6); padding-top: var(--street-space-5); border-top: var(--street-line) solid var(--street-border); }
.swatches { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: var(--street-grid-gap); margin-top: var(--street-space-4); }
.swatches li { display: grid; align-content: start; gap: var(--street-space-1); font-size: var(--street-type-caption); min-width: 0; }
.swatch { height: clamp(2.5rem, 6vw, 5.25rem); border: var(--street-line) solid var(--street-border); border-radius: var(--street-radius-sm); }
.foundation-measures, .motion-section { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: var(--street-grid-gap); }
.type-specimens, .spacing, .category-specimens, .specimen-stack { display: grid; align-content: start; gap: var(--street-space-4); }
.type-specimens, .spacing { margin-top: var(--street-space-4); }
.type-specimens li { display: grid; grid-template-columns: minmax(6rem, 1fr) minmax(0, 5fr); align-items: baseline; gap: var(--street-space-2); }
.spacing li { display: flex; align-items: center; gap: var(--street-space-2); }
.spacing li span:first-child { height: .7rem; background: var(--street-accent); }
.product-specimen, .categories-showcase { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: clamp(1.5rem, 4vw, 4rem); }
.product-example:nth-child(1) { max-width: 28rem; }
.product-example:nth-child(4) { align-self: end; }
.categories-showcase > h3 { grid-column: 1 / -1; }
.select-specimens, .quantity-examples { margin-top: var(--street-space-4); }
.quantity-examples { display: flex; flex-wrap: wrap; gap: var(--street-space-4); }
.commerce-details { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--street-space-5); }
.examples-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--street-space-2) var(--street-space-3); margin-top: var(--street-space-3); }
.examples-row > a { display: inline-flex; align-items: center; min-height: var(--street-control-height); }
.action-result { margin-top: var(--street-space-3); width: fit-content; }
.form-specimens { gap: clamp(1.5rem, 5vw, 5rem); }
.form-specimens > div { min-width: 0; max-width: 34rem; }
.choice-row { margin-top: 0; }
.feedback-specimens, .empty-specimens { margin-top: var(--street-space-4); }
.skeleton-example { display: grid; align-content: start; gap: var(--street-space-3); }
.motion-section { align-items: center; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); }
.motion-frame { position: relative; overflow: hidden; border-radius: var(--street-radius-media); background: var(--street-surface-subtle); aspect-ratio: 1.9; }
.motion-frame > div { position: absolute; inset: -1rem 0; }
.motion-frame img { width: 100%; height: 100%; object-fit: cover; }

@media (max-width: 959px) {
  .swatches { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .product-example:nth-child(4) { align-self: start; }
}
@media (max-width: 680px) {
  .foundation-intro, .foundation-measures, .commerce-details, .motion-section, .product-specimen, .categories-showcase { grid-template-columns: 1fr; }
  .foundation-bar nav { width: 100%; }
  .type-specimens li { grid-template-columns: minmax(0, 1fr); gap: var(--street-space-1); }
}
</style>
