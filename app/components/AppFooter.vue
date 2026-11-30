<script setup lang="ts">
import type { gsap } from 'gsap'
import { pieces } from '~/data/lookbook'
import { storefront } from '~/data/storefront'

const { t } = useI18n()
const whatsappUrl = useShopWhatsApp()
const hasPage = useStorefrontPages()
const { data: newsletter } = await useFetch('/api/newsletter', { default: () => ({ enabled: false }) })
const tickerCategories = ['sneakers', 'heels', 'shirts', 'caps', 'bags']
type InformationId = 'archive' | 'sizing' | 'shipping'
const practicalLinks = [
  { key: 'sizing', path: storefront.sizing, panel: 'sizing' },
  { key: 'shipping', path: storefront.shipping, panel: whatsappUrl ? 'shipping' : null },
  { key: 'contact', path: storefront.contact, panel: null },
  { key: 'privacy', path: storefront.privacy, panel: null },
] as const

const root = useTemplateRef<HTMLElement>('footer')
const tickerTrack = useTemplateRef<HTMLElement>('ticker-track')
const signature = useTemplateRef<HTMLElement>('signature')
const signatureMask = useTemplateRef<HTMLElement>('signature-mask')
const magnet = useTemplateRef<HTMLElement>('magnet')
const submitButton = useTemplateRef<HTMLButtonElement>('submit-button')
const emailInput = useTemplateRef<HTMLInputElement>('email')
const infoPanel = useTemplateRef<HTMLElement>('info-panel')
const activeInfo = ref<InformationId | null>(null)
const activeHeading = computed(() => activeInfo.value ? t(`footer.${activeInfo.value}`) : undefined)
const sizeRows = pieces.filter(piece => piece.sizes.length)
const email = ref('')
const feedback = ref<'invalid' | 'error' | 'success'>()
const submitting = ref(false)
const paused = ref(false)
const { $gsap, $scrollTrigger } = useNuxtApp()
let ctx: gsap.Context | undefined
let media: gsap.MatchMedia | undefined
let loop: gsap.core.Tween | undefined
let tickerHovered = false

function syncTicker() {
  loop?.paused(paused.value || tickerHovered)
}

function setTickerHover(event: PointerEvent, hovered: boolean) {
  if (event.pointerType !== 'mouse') return
  tickerHovered = hovered
  syncTicker()
}

function toggleTicker() {
  paused.value = !paused.value
  syncTicker()
}

async function subscribe() {
  if (submitting.value || !newsletter.value?.enabled) return
  if (!emailInput.value?.validity.valid) {
    feedback.value = 'invalid'
    emailInput.value?.focus()
    return
  }
  submitting.value = true
  feedback.value = undefined
  try {
    await $fetch('/api/newsletter', { method: 'POST', body: { email: email.value } })
    feedback.value = 'success'
    email.value = ''
  } catch {
    feedback.value = 'error'
  } finally {
    submitting.value = false
  }
}

async function openInfo(id: InformationId) {
  activeInfo.value = id
  await nextTick()
  $scrollTrigger.refresh()
  infoPanel.value?.focus()
}

onMounted(() => {
  const element = root.value
  const track = tickerTrack.value
  const wordmark = signature.value
  const mask = signatureMask.value
  const field = magnet.value
  const button = submitButton.value
  if (!element || !track || !wordmark || !mask) return

  ctx = $gsap.context(() => {
    media = $gsap.matchMedia(element)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      loop = $gsap.to(track, { xPercent: -50, duration: 26, ease: 'none', repeat: -1 })
      syncTicker()

      $gsap.fromTo(wordmark, { yPercent: 105 }, {
        yPercent: 0,
        duration: 0.92,
        ease: 'power4.out',
        scrollTrigger: { trigger: mask, start: 'top 94%', once: true },
      })

      return () => { loop = undefined }
    })

    media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const listeners = new AbortController()
      const options = { signal: listeners.signal }
      if (field && button) {
        const x = $gsap.quickTo(button, 'x', { duration: 0.22, ease: 'power4.out' })
        const y = $gsap.quickTo(button, 'y', { duration: 0.22, ease: 'power4.out' })
        field.addEventListener('pointermove', (event) => {
          const bounds = field.getBoundingClientRect()
          x((event.clientX - bounds.left - bounds.width / 2) * 0.15)
          y((event.clientY - bounds.top - bounds.height / 2) * 0.22)
        }, options)
        field.addEventListener('pointerleave', () => { x(0); y(0) }, options)
      }

      element.querySelectorAll<HTMLAnchorElement>('[data-footer-link]').forEach((link) => {
        const label = link.querySelector('span')
        if (!label) return
        const shift = $gsap.to(label, { x: 7, duration: 0.2, ease: 'power4.out', paused: true })
        link.addEventListener('pointerenter', () => shift.play(), options)
        link.addEventListener('pointerleave', () => { if (!link.matches(':focus-visible')) shift.reverse() }, options)
        link.addEventListener('focus', () => shift.play(), options)
        link.addEventListener('blur', () => { if (!link.matches(':hover')) shift.reverse() }, options)
      })

      return () => listeners.abort()
    })
  }, element)
})

onUnmounted(() => {
  media?.revert()
  ctx?.revert()
})
</script>

<template>
  <footer ref="footer" class="app-footer">
    <div class="footer-ticker">
      <p class="sr-only">{{ t('footer.tickerLabel') }}</p>
      <div class="ticker-viewport" aria-hidden="true" @pointerenter="setTickerHover($event, true)" @pointerleave="setTickerHover($event, false)">
        <div ref="ticker-track" class="footer-ticker-track">
          <div v-for="copy in 2" :key="copy" class="ticker-copy">
            <span v-for="category in tickerCategories" :key="category">{{ t(`categories.${category}`) }}</span>
          </div>
        </div>
      </div>
      <button type="button" class="ticker-control" :aria-label="t(paused ? 'footer.resume' : 'footer.pause')" @click="toggleTicker">
        <Icon v-if="paused" name="lucide:play" aria-hidden="true" />
        <Icon v-else name="lucide:pause" aria-hidden="true" />
      </button>
    </div>

    <div class="shell">
      <div class="footer-grid">
        <section class="drop-alert" aria-labelledby="drop-alert-title">
          <h2 id="drop-alert-title">{{ t('footer.newsletter.firstLine') }}<br>{{ t('footer.newsletter.secondLine') }}</h2>
          <p class="drop-copy">{{ t(newsletter?.enabled ? 'footer.newsletter.description' : 'footer.browseDescription') }}</p>
          <form v-if="newsletter?.enabled" class="drop-form" novalidate @submit.prevent="subscribe">
            <label for="drop-alert-email">{{ t('footer.newsletter.email') }}</label>
            <div class="drop-fields">
              <input
                id="drop-alert-email"
                ref="email"
                v-model="email"
                type="email"
                autocomplete="email"
                :placeholder="t('footer.newsletter.placeholder')"
                required
                maxlength="254"
                :readonly="submitting"
                aria-describedby="drop-alert-status"
                :aria-invalid="feedback === 'invalid' || undefined"
                @input="feedback = undefined"
              >
              <div ref="magnet" class="submit-slot">
                <button ref="submit-button" type="submit" class="drop-submit" :disabled="submitting">
                  {{ t(submitting ? 'footer.newsletter.submitting' : 'footer.newsletter.submit') }}
                </button>
              </div>
            </div>
            <output id="drop-alert-status" class="drop-feedback" :class="{ 'drop-feedback-active': feedback }" role="status">
              {{ feedback ? t(`footer.newsletter.${feedback}`) : '' }}
            </output>
          </form>
          <NuxtLink v-else :to="hasPage(storefront.collections) ? storefront.collections : '/#lookbook'" class="drop-browse">{{ t('footer.browse') }}</NuxtLink>
        </section>

        <div class="footer-guide">
          <nav class="footer-links" :aria-label="t('footer.navigation')">
            <div class="link-group">
              <h2>{{ t('footer.shop') }}</h2>
              <NuxtLink v-if="hasPage(storefront.collections)" :to="storefront.collections" data-footer-link><span>{{ t('footer.collections') }}</span></NuxtLink>
              <span v-else class="footer-link-disabled" aria-disabled="true">{{ t('footer.collections') }}</span>
              <NuxtLink v-if="hasPage(storefront.archives)" :to="storefront.archives" data-footer-link><span>{{ t('footer.archive') }}</span></NuxtLink>
              <a v-else href="#footer-details" data-footer-link aria-controls="footer-details" :aria-expanded="activeInfo === 'archive'" @click.prevent="openInfo('archive')"><span>{{ t('footer.archive') }}</span></a>
            </div>
            <div class="link-group">
              <h2>{{ t('footer.practical') }}</h2>
              <template v-for="item in practicalLinks" :key="item.key">
                <NuxtLink v-if="hasPage(item.path)" :to="item.path" data-footer-link><span>{{ t(`footer.${item.key}`) }}</span></NuxtLink>
                <a
                  v-else-if="item.panel"
                  href="#footer-details"
                  data-footer-link
                  aria-controls="footer-details"
                  :aria-expanded="activeInfo === item.panel"
                  @click.prevent="openInfo(item.panel)"
                ><span>{{ t(`footer.${item.key}`) }}</span></a>
                <span v-else class="footer-link-disabled" aria-disabled="true">{{ t(`footer.${item.key}`) }}</span>
              </template>
            </div>
          </nav>

          <section id="footer-details" ref="info-panel" class="footer-details" tabindex="-1" :aria-label="activeHeading" v-show="activeInfo">
            <h3>{{ activeHeading }}</h3>
            <p v-if="activeInfo === 'archive'">{{ t('footer.archiveDescription') }} <NuxtLink to="/#lookbook">{{ t('footer.archiveLink') }}</NuxtLink></p>
            <dl v-else-if="activeInfo === 'sizing'" class="size-list">
              <div v-for="piece in sizeRows" :key="piece.id"><dt>{{ t(`categories.${piece.category}`) }}</dt><dd>{{ piece.sizes.join(', ') }}</dd></div>
            </dl>
            <p v-else-if="activeInfo === 'shipping'">{{ t('footer.shippingDescription') }} <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer">{{ t('footer.shippingLink') }}</a></p>
          </section>
        </div>
      </div>

      <div class="footer-signoff">
        <a href="#top" class="back-to-top">{{ t('footer.backToTop') }} <Icon name="lucide:arrow-up" aria-hidden="true" /></a>
        <div ref="signature-mask" class="signature-mask">
          <div ref="signature" class="footer-signature">
            <svg viewBox="0 0 1200 188" role="img" :aria-label="t('brand')">
              <text x="0" y="170" textLength="1195" lengthAdjust="spacingAndGlyphs">{{ t('brand') }}</text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer { color: var(--color-chalk); background: var(--color-ink); }
.footer-ticker { display: grid; grid-template-columns: minmax(0, 1fr) auto; border-block: 1px solid var(--color-rule-dark); font-size: .9rem; }
.ticker-viewport { align-content: center; overflow: hidden; }
.footer-ticker-track { display: flex; width: max-content; white-space: nowrap; }
.ticker-copy { display: flex; justify-content: space-around; align-items: center; gap: 2rem; min-width: 100vw; padding-inline: 1rem; }
.ticker-copy > span::after { margin-left: 1.6rem; content: '·'; }
.ticker-control { display: grid; place-items: center; width: 48px; height: 44px; border-left: 1px solid var(--color-rule-dark); }
.ticker-control:hover { color: var(--color-ink); background: var(--color-concrete); }
.ticker-control:focus-visible { outline-offset: -4px; }

.footer-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); margin-block: clamp(2rem, 6vw, 6rem); }
.drop-alert, .footer-guide { grid-column: span 6; min-width: 0; }
.drop-alert { display: grid; align-content: space-between; gap: 1.1rem; padding: clamp(1rem, 3.3vw, 3.5rem); border: 1px solid var(--color-rule-light); color-scheme: light; color: var(--color-ink); background: var(--color-concrete); }
.drop-alert h2 { font-family: "Archivo Black", "Arial Black", sans-serif; font-size: clamp(2.15rem, 5vw, 5.75rem); line-height: .88; letter-spacing: -.085em; text-transform: uppercase; }
.drop-copy { max-width: 38ch; font-size: clamp(1rem, 1.5vw, 1.2rem); }
.drop-form { display: grid; gap: .5rem; min-width: 0; }
.drop-form label { font-size: .9rem; font-weight: 600; }
.drop-fields { display: grid; grid-template-columns: minmax(0, 1fr) auto; border: 1px solid var(--color-rule-light); }
.drop-fields input { min-width: 0; width: 100%; padding: .7rem .85rem; background: transparent; }
.drop-fields input:focus-visible { outline: 2px solid var(--color-ink); outline-offset: -2px; }
.submit-slot { position: relative; display: grid; }
.drop-submit { z-index: 1; min-height: 46px; padding: .65rem .9rem; color: var(--color-chalk); background: var(--color-ink); font-weight: 600; }
.drop-submit:focus-visible { outline-color: var(--color-chalk); outline-offset: -4px; }
.drop-submit:disabled { cursor: wait; }
.drop-browse { display: inline-flex; align-items: center; min-height: 44px; justify-self: start; padding: .65rem .9rem; color: var(--color-chalk); background: var(--color-ink); font-weight: 600; }
.drop-browse:hover { text-decoration: underline; text-underline-offset: .2em; }
.drop-feedback { min-height: 2.5em; font-size: .875rem; line-height: 1.35; }
.drop-feedback-active { font-weight: 600; }

.footer-guide { align-self: end; margin-left: clamp(1.5rem, 5vw, 5.5rem); }
.footer-links { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border-block: 1px solid var(--color-rule-dark); }
.link-group { display: grid; align-content: start; padding-block: 1.1rem; }
.link-group + .link-group { padding-left: clamp(.8rem, 2.8vw, 2.5rem); border-left: 1px solid var(--color-rule-dark); }
.link-group h2 { margin-bottom: .35rem; font-size: 1.08rem; font-weight: 700; }
.link-group a { display: flex; align-items: center; width: fit-content; min-height: 44px; padding-right: .55rem; }
.footer-link-disabled { display: flex; align-items: center; min-height: 44px; opacity: .55; }
.link-group a span { display: block; }
.link-group a:hover, .link-group a[aria-expanded="true"], .footer-details a { text-decoration: underline; text-underline-offset: .2em; }
.footer-details { padding-block: 1rem; border-bottom: 1px solid var(--color-rule-dark); scroll-margin-top: 1rem; }
.footer-details:focus-visible { outline: 1px solid var(--color-chalk); outline-offset: 4px; }
.footer-details h3 { margin-bottom: .6rem; font-weight: 700; }
.size-list div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .25rem .9rem; padding: .45rem 0; border-top: 1px solid var(--color-rule-dark); }

.footer-signoff { border-top: 1px solid var(--color-rule-dark); padding-bottom: clamp(.6rem, 2vw, 2rem); }
.back-to-top { display: flex; justify-content: flex-end; align-items: center; gap: .45rem; width: max-content; min-height: 44px; margin-left: auto; padding-inline: .8rem; border: 1px solid var(--color-rule-dark); border-top-width: 0; font-size: .9rem; }
.back-to-top:hover { text-decoration: underline; text-underline-offset: .25em; }
.signature-mask { overflow: hidden; }
.footer-signature svg { display: block; width: 100%; height: auto; overflow: visible; }
.footer-signature text { fill: currentColor; font-family: "Archivo Black", "Arial Black", sans-serif; font-size: 224px; }

@media (max-width: 899px) {
  .footer-grid { row-gap: 1.5rem; }
  .drop-alert, .footer-guide { grid-column: 1 / -1; }
  .footer-guide { margin-left: 0; }
}
@media (max-width: 400px) {
  .drop-fields input { padding-inline: .5rem; }
  .drop-submit { padding-inline: .65rem; }
}
@media (prefers-reduced-motion: reduce) {
  .footer-ticker { grid-template-columns: minmax(0, 1fr); }
  .ticker-viewport { overflow-x: auto; min-height: 44px; }
  .ticker-copy + .ticker-copy, .ticker-control { display: none; }
}
</style>
