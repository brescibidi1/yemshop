<script setup lang="ts">
import type { gsap } from 'gsap'
import { NuxtLink } from '#components'
import { shopCategories, storefront } from '~/data/storefront'

const props = defineProps<{ cartCount: number }>()
const emit = defineEmits<{ openCart: [] }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const route = useRoute()
const hasPage = useStorefrontPages()
const header = useTemplateRef<HTMLElement>('header')
const counter = useTemplateRef<HTMLElement>('counter')
const menu = useTemplateRef<HTMLElement>('menu')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const toggleStroke = useTemplateRef<HTMLElement>('toggleStroke')
const menuOpen = ref(false)
const footwear = [
  { ...shopCategories[0], image: '/images/TRK-01.webp', description: 'navigation.collectionDescriptions.sneakers' },
  { ...shopCategories[1], image: '/images/ANG-02.webp', description: 'navigation.collectionDescriptions.heels' },
]
const collectionLinks = [
  { path: storefront.collections, label: 'navigation.allPieces', description: 'navigation.collectionDescriptions.all' },
  { ...shopCategories[2], description: 'navigation.collectionDescriptions.shirts' },
  { ...shopCategories[3], description: 'navigation.collectionDescriptions.caps' },
  { ...shopCategories[4], description: 'navigation.collectionDescriptions.bags' },
]

const currentPath = computed(() => route.path.replace(/\/$/, '') || storefront.home)
const collectionsActive = computed(() =>
  currentPath.value === storefront.collections ||
  currentPath.value.startsWith(`${storefront.collections}/`) ||
  currentPath.value.startsWith(`${storefront.products}/`),
)

let ctx: gsap.Context | undefined
let animateCounter: (() => void) | undefined
let animateToggle: ((open: boolean) => void) | undefined

watch(() => props.cartCount, () => animateCounter?.(), { flush: 'post' })
watch(menuOpen, open => animateToggle?.(open))
watch(() => route.fullPath, () => { menuOpen.value = false })

function openCart() {
  menuOpen.value = false
  emit('openCart')
}

function closeOnFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !menu.value?.contains(event.relatedTarget)) {
    menuOpen.value = false
  }
}

onMounted(() => {
  const element = header.value
  const count = counter.value
  if (!element || !count) return

  ctx = $gsap.context(() => {
    const events = new AbortController()
    document.addEventListener('pointerdown', ({ target }) => {
      if (target instanceof Node && !menu.value?.contains(target)) menuOpen.value = false
    }, { signal: events.signal })

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !menuOpen.value) return
      menuOpen.value = false
      trigger.value?.focus()
    }, { signal: events.signal })

    const media = $gsap.matchMedia(element)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const roll = $gsap.fromTo(count, { yPercent: 105 }, {
        yPercent: 0, ease: 'power4.out', duration: .32, immediateRender: false, paused: true,
      })
      animateCounter = () => { roll.restart() }

      const toggle = $gsap.fromTo(toggleStroke.value, { rotation: 90 }, {
        rotation: 0, ease: 'power4.out', duration: .32, paused: true,
      })
      toggle.progress(Number(menuOpen.value))
      animateToggle = (open) => { open ? toggle.play() : toggle.reverse() }

      return () => {
        animateCounter = undefined
        animateToggle = undefined
      }
    })
    return () => {
      events.abort()
      media.revert()
    }
  }, element)
})

onUnmounted(() => ctx?.revert())
</script>

<template>
  <header ref="header" class="masthead">
    <div class="shell masthead-frame">
      <div ref="menu" class="collections-menu" @focusout="closeOnFocusOut">
        <button
          ref="trigger"
          type="button"
          class="collections-trigger"
          :class="{ 'collections-active': collectionsActive }"
          :aria-label="t('footer.collections')"
          :aria-expanded="menuOpen"
          aria-controls="masthead-collections"
          @click="menuOpen = !menuOpen"
        >
          <span class="collections-label">{{ t('footer.collections') }}</span>
          <span class="collections-toggle-icon" aria-hidden="true">
            <Icon name="lucide:minus" />
            <span ref="toggleStroke" class="collections-toggle-stroke"><Icon name="lucide:minus" /></span>
          </span>
          <Icon class="collections-compact-icon" :name="menuOpen ? 'lucide:x' : 'lucide:menu'" aria-hidden="true" />
        </button>

        <nav
          id="masthead-collections"
          v-show="menuOpen"
          class="collections-panel"
          :aria-label="t('navigation.collections')"
        >
          <ul class="collections-footwear">
            <li v-for="category in footwear" :key="category.path">
              <component
                :is="hasPage(category.path) ? NuxtLink : 'span'"
                :to="hasPage(category.path) ? category.path : undefined"
                :aria-disabled="hasPage(category.path) ? undefined : true"
                class="footwear-entry"
                @click="hasPage(category.path) && (menuOpen = false)"
              >
                <img v-if="menuOpen" :src="category.image" alt="" width="240" height="160" decoding="async" />
                <span class="collections-caption">
                  <span class="collections-name">{{ t(category.label) }}</span>
                  <span class="collections-description">{{ t(category.description) }}</span>
                </span>
              </component>
            </li>
          </ul>
          <ul class="collections-links">
            <li v-for="category in collectionLinks" :key="category.path">
              <component
                :is="hasPage(category.path) ? NuxtLink : 'span'"
                :to="hasPage(category.path) ? category.path : undefined"
                :aria-disabled="hasPage(category.path) ? undefined : true"
                @click="hasPage(category.path) && (menuOpen = false)"
              >
                <span class="collections-caption">
                  <span class="collections-name">{{ t(category.label) }}</span>
                  <span class="collections-description">{{ t(category.description) }}</span>
                </span>
                <Icon v-if="hasPage(category.path)" name="lucide:arrow-up-right" aria-hidden="true" />
              </component>
            </li>
          </ul>
          <ul class="collections-practical">
            <li><NuxtLink :to="storefront.shipping" @click="menuOpen = false">{{ t('footer.shipping') }}</NuxtLink></li>
            <li><NuxtLink :to="storefront.sizing" @click="menuOpen = false">{{ t('footer.sizing') }}</NuxtLink></li>
          </ul>
        </nav>
        <AppSearch @open="menuOpen = false" />
        <NuxtLink :to="storefront.shipping" class="masthead-practical" @click="menuOpen = false">{{ t('footer.shipping') }}</NuxtLink>
      </div>

      <NuxtLink :to="storefront.home" class="brand-word" :aria-label="t('navigation.home')">
        {{ t('brand') }}
      </NuxtLink>

      <div class="masthead-actions">
        <NuxtLink :to="storefront.sizing" class="masthead-practical">{{ t('footer.sizing') }}</NuxtLink>
        <button
          type="button"
          class="masthead-cart"
          :aria-label="t('cart.openLabel', { quantity: t('cart.itemCount', cartCount) })"
          aria-haspopup="dialog"
          aria-controls="lookbook-cart"
          @click="openCart"
        >
          <Icon name="lucide:shopping-bag" aria-hidden="true" />
          <span class="masthead-cart-label">{{ t('navigation.cart') }}</span>
          <span class="masthead-cart-window technical" aria-hidden="true">
            <span ref="counter">{{ String(cartCount).padStart(2, '0') }}</span>
          </span>
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.masthead {
  position: sticky;
  z-index: 10;
  top: 0;
  border-bottom: 1px solid var(--color-rule-dark);
  color: var(--color-chalk);
  background: var(--color-ink);
}
.masthead-frame {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  min-height: 74px;
  gap: clamp(.65rem, 2vw, 2rem);
}
.brand-word {
  justify-self: center;
  display: flex;
  align-items: center;
  min-height: 44px;
  font-family: "Syne", var(--font-display);
  font-size: clamp(1.3rem, 3.1vw, 3rem);
  font-weight: 800;
  line-height: .95;
  letter-spacing: -.075em;
  white-space: nowrap;
}
.collections-menu, .masthead-actions {
  display: flex;
  align-items: center;
  gap: clamp(1rem, 2vw, 2rem);
}
.collections-menu { justify-self: start; }
.collections-menu { gap: clamp(.25rem, 1.15vw, 1rem); }
.masthead-actions { justify-self: end; }
.masthead-practical { display: none; }
.masthead-practical:is(:hover, [aria-current="page"]),
.collections-panel .collections-practical a:is(:hover, [aria-current="page"]) {
  text-decoration: underline;
  text-underline-offset: .3em;
}
.collections-trigger {
  display: flex;
  align-items: center;
  gap: .55rem;
  min-height: 44px;
  font-size: .95rem;
  font-weight: 700;
}
.collections-trigger:is(:hover, [aria-expanded="true"], .collections-active) {
  text-decoration: underline;
  text-underline-offset: .35em;
}
.collections-trigger .iconify { flex: none; }
.collections-toggle-icon, .collections-toggle-stroke { display: grid; place-items: center; }
.collections-toggle-icon > * { grid-area: 1 / 1; }
.collections-toggle-stroke { transform: rotate(90deg); }
[aria-expanded="true"] .collections-toggle-stroke { transform: rotate(0); }
.collections-compact-icon { display: none; }
.collections-panel {
  position: absolute;
  top: 100%;
  left: 0;
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  width: min(100%, 37rem);
  max-height: calc(100dvh - 74px);
  overflow: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--color-rule-dark);
  color: var(--color-ink);
  color-scheme: light;
  background: var(--color-concrete);
}
.collections-footwear {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: .75rem;
  padding: 1rem;
}
.footwear-entry {
  display: grid;
  gap: .45rem;
  font-weight: 700;
}
.footwear-entry img {
  width: 100%;
  height: auto;
  aspect-ratio: 1.2;
  object-fit: cover;
  background: var(--color-rule-light);
}
.collections-links {
  display: grid;
  border-left: 1px solid var(--color-rule-light);
}
.collections-links li + li { border-top: 1px solid var(--color-rule-light); }
.collections-links li > * {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  min-height: 44px;
  height: 100%;
  padding: .45rem 1rem;
}
.collections-practical {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid var(--color-rule-light);
}
.collections-practical li + li { border-left: 1px solid var(--color-rule-light); }
.collections-practical a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: .4rem .75rem;
  font-size: .875rem;
  font-weight: 700;
}
.collections-panel a:is(:hover, [aria-current="page"]) {
  text-decoration: underline;
  text-underline-offset: .25em;
}
.collections-panel a:focus-visible { outline-offset: -3px; }
.collections-description { display: none; }
.masthead-cart {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: .55rem;
  min-height: 44px;
  padding-inline: .7rem 1rem;
  color: var(--color-ink);
  font-size: .88rem;
  font-weight: 700;
}
@media (min-width: 1100px) {
  .masthead-practical {
    display: flex;
    align-items: center;
    min-height: 44px;
    font-size: .875rem;
    font-weight: 700;
    white-space: nowrap;
  }
  .collections-practical { display: none; }
}
.masthead-cart::before {
  position: absolute;
  z-index: -1;
  inset: 0;
  background: var(--color-concrete);
  clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%);
  content: '';
}
.masthead-cart:hover::before { background: var(--color-chalk); }
.masthead-cart:focus-visible { outline-color: var(--color-chalk); }
.masthead-cart > .iconify { font-size: 1rem; flex: none; }
.masthead-cart-window {
  display: grid;
  overflow: hidden;
  min-width: 2.8ch;
  padding-left: .5rem;
  border-left: 1px solid var(--color-rule-light);
  text-align: center;
  font-variant-numeric: tabular-nums;
}
@media (min-width: 900px) {
  .collections-panel {
    grid-template-columns: minmax(0, 2.35fr) minmax(0, 1fr);
    width: 100%;
  }
  .collections-footwear {
    grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
    gap: clamp(1rem, 2.2vw, 2.25rem);
    padding: clamp(1.25rem, 2.5vw, 2.5rem);
  }
  .collections-footwear li + li { padding-top: clamp(.75rem, 2vw, 1.75rem); }
  .footwear-entry { gap: .85rem; }
  .footwear-entry img {
    aspect-ratio: 16 / 9;
    max-height: clamp(9rem, 30vh, 19rem);
  }
  .collections-caption { display: grid; gap: .25rem; }
  .footwear-entry .collections-name {
    font-family: var(--font-display);
    font-size: clamp(1.15rem, 2vw, 2rem);
    font-weight: 400;
    letter-spacing: -.055em;
    line-height: 1.05;
  }
  .collections-description {
    display: block;
    font-size: .875rem;
    font-weight: 400;
    line-height: 1.4;
  }
  .collections-links li > * { padding: .65rem clamp(1rem, 2vw, 2rem); }
  .collections-links .collections-name { font-weight: 700; }
  .collections-panel a:is(:hover, [aria-current="page"]) { text-decoration: none; }
  .collections-panel a:is(:hover, [aria-current="page"]) .collections-name {
    text-decoration: underline;
    text-underline-offset: .25em;
  }
}
@media (max-width: 599px) {
  .masthead-frame { min-height: 60px; gap: .25rem; }
  .brand-word { font-size: clamp(.75rem, 3.9vw, 1.95rem); }
  .collections-menu { gap: 0; }
  .collections-trigger { gap: .25rem; font-size: .83rem; }
  .masthead-cart { gap: .35rem; padding-inline: .5rem .65rem; }
  .masthead-cart-label { display: none; }
  .masthead-cart-window { padding-left: .35rem; }
  .collections-panel { max-height: calc(100dvh - 60px); }
}
@media (max-width: 599px) {
  .collections-trigger { min-width: 44px; font-size: 1.25rem; }
  .collections-label, .collections-toggle-icon { display: none; }
  .collections-compact-icon { display: inline-block; }
}
@media (max-width: 420px) {
  .collections-panel { grid-template-columns: 1fr; }
  .collections-footwear { padding: .75rem; }
  .footwear-entry img { aspect-ratio: 1.6; }
  .collections-links { border-top: 1px solid var(--color-rule-light); border-left: 0; }
}
</style>
