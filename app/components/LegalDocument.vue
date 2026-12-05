<script setup lang="ts">
import type { gsap } from 'gsap'
import { legalDocuments, legalRevision, type LegalDocumentId } from '~/data/legal-documents'
import { storefront } from '~/data/storefront'
import { formattedStorePhone, receptionModes } from '~~/shared/store-settings'

const props = defineProps<{ document: LegalDocumentId }>()
const { t, tm, locale } = useI18n()
const { $gsap } = useNuxtApp()
const store = useStorefrontSettings()
const whatsapp = useShopWhatsApp()
const email = computed(() => store.value?.email ? 'mailto:' + encodeURIComponent(store.value.email).replace('%40', '@') : '')
const available = computed(() => receptionModes.filter(mode => store.value?.[mode].enabled))
const metadata = computed(() => legalDocuments[props.document])
const prefix = computed(() => 'editorialLegal.documents.' + props.document)
const revised = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(legalRevision)))
const brand = computed(() => store.value?.name || t('brand'))
const otherDocuments = computed(() => (Object.keys(legalDocuments) as LegalDocumentId[]).filter(id => id !== props.document))
const root = useTemplateRef<HTMLElement>('root')
const directory = useTemplateRef<HTMLElement>('directory')
const mobile = ref(false)
const active = ref<string>(metadata.value.sections[0])
let header: HTMLElement | null
let headerHeight = 0
let frame = 0
let resize: ResizeObserver | undefined
let breakpoint: MediaQueryList | undefined
let motion: gsap.Context | undefined

function paragraphs(section: string) {
  const content = tm(prefix.value + '.sections.' + section + '.paragraphs')
  return Array.isArray(content) ? content.length : 0
}

function updateCurrentSection() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const headings = root.value?.querySelectorAll<HTMLElement>('[data-legal-heading]')
    if (!headings?.length) return
    let current = headings[0]!.id
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top > headerHeight + 62) break
      current = heading.id
    }
    active.value = current
  })
}

function measureHeader() {
  headerHeight = header?.getBoundingClientRect().height ?? 0
  root.value?.style.setProperty('--legal-header-height', headerHeight + 'px')
  updateCurrentSection()
}

function refreshLayout() { mobile.value = breakpoint?.matches ?? false }

function selectSection(section: string, event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (directory.value instanceof HTMLDetailsElement) directory.value.open = false
  requestAnimationFrame(() => document.getElementById(section)?.focus({ preventScroll: true }))
}

onMounted(() => {
  header = document.querySelector('.commerce-header')
  breakpoint = matchMedia('(max-width: 759px)')
  refreshLayout()
  breakpoint.addEventListener('change', refreshLayout)
  measureHeader()
  if (header) {
    resize = new ResizeObserver(measureHeader)
    resize.observe(header)
  }
  window.addEventListener('scroll', updateCurrentSection, { passive: true })
  const fragment = window.location.hash.slice(1)
  if (metadata.value.sections.some(section => section === fragment)) {
    void nextTick(() => {
      document.getElementById(fragment)?.scrollIntoView()
      updateCurrentSection()
    })
  }
  if ($gsap && root.value && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    motion = $gsap.context(() => {
      $gsap.from('[data-legal-enter]', { opacity: .68, y: 6, duration: .28, stagger: .05, ease: 'power2.out', clearProps: 'opacity,transform' })
    }, root.value)
  }
})

onUnmounted(() => {
  cancelAnimationFrame(frame)
  resize?.disconnect()
  breakpoint?.removeEventListener('change', refreshLayout)
  window.removeEventListener('scroll', updateCurrentSection)
  motion?.revert()
})
</script>

<template>
  <main ref="root" class="legal-document">
    <header class="legal-introduction" data-retail-surface="dark">
      <div class="street-container legal-frame">
        <nav class="legal-crumb" :aria-label="t('shop.breadcrumb')" data-legal-enter>
          <NuxtLink :to="storefront.home">{{ t('commerce.home') }}</NuxtLink>
          <Icon name="ph:caret-right" aria-hidden="true" />
          <span aria-current="page">{{ t(prefix + '.title') }}</span>
        </nav>
        <div class="legal-intro-copy" data-legal-enter>
          <h1>{{ t(prefix + '.title') }}</h1>
          <p>{{ t(prefix + '.intro') }}</p>
          <ul class="legal-meta">
            <li v-if="metadata.status === 'draft'">{{ t('editorialLegal.draft') }}</li>
            <li><time :datetime="legalRevision">{{ t('editorialLegal.revision', { date: revised }) }}</time></li>
          </ul>
        </div>
      </div>
    </header>

    <div class="street-container legal-frame legal-workspace">
      <div class="legal-sidebar">
        <component :is="mobile ? 'details' : 'div'" ref="directory" class="legal-directory">
          <summary v-if="mobile">{{ t('editorialLegal.contents') }} <Icon name="ph:caret-down" aria-hidden="true" /></summary>
          <h2 v-else>{{ t('editorialLegal.contents') }}</h2>
          <nav :aria-label="t('editorialLegal.contents')">
            <ol>
              <li v-for="(section,index) in metadata.sections" :key="section">
                <a :href="'#' + section" :aria-current="active === section ? 'location' : undefined" @click="selectSection(section,$event)">
                  <span aria-hidden="true">{{ String(index + 1).padStart(2,'0') }}</span>
                  {{ t(prefix + '.sections.' + section + '.title') }}
                </a>
              </li>
            </ol>
          </nav>
        </component>
      </div>

      <article class="legal-reading" :aria-label="t(prefix + '.title')">
        <section v-for="(section,index) in metadata.sections" :key="section" class="legal-section" :aria-labelledby="section">
          <h2 :id="section" data-legal-heading tabindex="-1">
            <span aria-hidden="true">{{ String(index + 1).padStart(2,'0') }}</span>
            {{ t(prefix + '.sections.' + section + '.title') }}
          </h2>
          <div class="legal-copy">
            <p v-for="number in paragraphs(section)" :key="number">{{ t(prefix + '.sections.' + section + '.paragraphs.' + (number - 1), { brand }) }}</p>

            <template v-if="section === 'boutique' && (store?.email || store?.whatsapp)">
              <dl class="legal-facts">
                <div v-if="email"><dt>{{ t('editorialLegal.contact.email') }}</dt><dd><a :href="email">{{ store?.email }}</a></dd></div>
                <div v-if="whatsapp && store?.whatsapp"><dt>WhatsApp</dt><dd><a :href="whatsapp" target="_blank" rel="noopener noreferrer">{{ formattedStorePhone(store.whatsapp) }}</a></dd></div>
              </dl>
            </template>
            <NuxtLink v-if="section === 'sneaklab' || section === 'responsable'" :to="storefront.legal">{{ t('editorialLegal.documents.mentions-legales.title') }}</NuxtLink>

            <template v-if="section === 'livraison-et-retrait'">
              <ul v-if="available.length" class="legal-services">
                <li v-for="mode in available" :key="mode">
                  <strong>{{ t('storeSettings.' + mode) }}</strong>
                  <p v-if="store?.[mode].information" class="legal-policy-text">{{ store[mode].information }}</p>
                </li>
              </ul>
              <p v-else>{{ t(store ? 'assistance.shipping.noService' : 'assistance.shipping.unavailable') }}</p>
            </template>
            <div v-if="section === 'retractation' && store?.returnsInformation" class="legal-policy">
              <h3>{{ t('editorialLegal.returnPolicy') }}</h3>
              <p class="legal-policy-text">{{ store.returnsInformation }}</p>
              <p>{{ t('assistance.returns.rights') }}</p>
            </div>
            <NuxtLink v-if="section === 'livraison-et-retrait' || section === 'retractation'" :to="storefront.shipping">{{ t('footer.shipping') }}</NuxtLink>
            <a v-if="section === 'hebergement'" href="https://vercel.com/contact" target="_blank" rel="noopener noreferrer">{{ t('editorialLegal.hostContact') }}</a>
            <a v-if="section === 'droits'" href="https://service.apdp.bj/" target="_blank" rel="noopener noreferrer">{{ t('editorialLegal.apdp') }}</a>
            <a v-if="section === 'whatsapp'" href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">{{ t('editorialLegal.whatsappPolicy') }}</a>
            <NuxtLink v-if="section === 'stockage'" :to="storefront.cookies">{{ t('editorialLegal.documents.cookies.title') }}</NuxtLink>
            <CookiePreferencesLink v-if="section === 'preferences'" class="street-action" data-variant="outline">{{ t('editorialLegal.preferences.open') }}</CookiePreferencesLink>
          </div>
        </section>

        <aside v-if="whatsapp || email" class="legal-support">
          <div>
            <h2>{{ t('editorialLegal.contact.title') }}</h2>
            <p>{{ t('editorialLegal.contact.copy') }}</p>
          </div>
          <NuxtLink :to="storefront.contact" class="street-action" data-variant="outline">
            {{ t('modern.contactUs') }} <Icon name="ph:arrow-right" aria-hidden="true" />
          </NuxtLink>
        </aside>
        <nav class="legal-related" :aria-label="t('editorialLegal.related')">
          <h2>{{ t('editorialLegal.related') }}</h2>
          <NuxtLink v-for="id in otherDocuments" :key="id" :to="'/' + id">{{ t('editorialLegal.documents.' + id + '.title') }}</NuxtLink>
        </nav>
      </article>
    </div>
  </main>
</template>

<style scoped>
.legal-document { --legal-header-height:7rem; background:var(--street-page); }
.legal-frame { max-width:72rem; }
.legal-introduction { padding-block:.48rem clamp(1.15rem,2.8vw,2.1rem); background:var(--street-black); color:var(--street-text); }
.legal-crumb { display:flex; align-items:center; gap:.5rem; color:var(--street-text-muted); font-size:.75rem; }
.legal-crumb a { display:inline-flex; align-items:center; min-height:44px; color:var(--street-text); }
.legal-crumb a:hover { text-decoration:underline; }
.legal-intro-copy { border-inline-start:3px solid var(--street-accent); padding-inline-start:clamp(.7rem,2vw,1.4rem); }
.legal-introduction h1 { font:600 clamp(2.15rem,4.3vw,4rem)/1.04 var(--street-font-display); letter-spacing:normal; text-wrap:balance; }
.legal-intro-copy p { max-width:59ch; margin-top:.55rem; color:var(--street-text-muted); font-size:var(--street-type-small); }
.legal-meta { display:flex; align-items:center; flex-wrap:wrap; gap:.2rem .8rem; margin-top:.65rem; color:var(--street-text-muted); font-size:.74rem; }
.legal-meta li:has(+ li) { padding-inline-end:.8rem; border-inline-end:1px solid var(--street-border); color:var(--street-accent-ink); font-weight:720; }
.legal-workspace { display:grid; grid-template-columns:minmax(0,15rem) minmax(0,47.5rem); gap:clamp(1.25rem,4.4vw,4.25rem); padding-block:clamp(1.3rem,3.6vw,2.7rem) clamp(2rem,5vw,4.5rem); }
.legal-sidebar { position:sticky; top:calc(var(--legal-header-height) + 1.15rem); align-self:start; }
.legal-directory { border-block:1px solid var(--street-border); padding-block:.45rem; }
.legal-directory h2,.legal-directory summary { padding:.38rem .65rem .48rem; font-weight:800; font-size:.88rem; }
.legal-directory li a { display:grid; grid-template-columns:1.3rem minmax(0,1fr); gap:.4rem; align-items:center; padding:.35rem .65rem; min-height:44px; border-inline-start:2px solid transparent; font-size:.8rem; line-height:1.25; }
.legal-directory li a span { color:var(--street-text-muted); font-size:.73rem; font-variant-numeric:tabular-nums; }
.legal-directory a:hover { background:var(--street-surface-subtle); }
.legal-directory a[aria-current] { border-inline-start-color:var(--street-accent); background:var(--street-surface-subtle); font-weight:750; }
.legal-directory a[aria-current] span { color:var(--street-accent-ink); }
.legal-reading { min-width:0; }
.legal-section { padding-block:clamp(1.05rem,2.55vw,1.75rem); border-top:1px solid var(--street-border); }
.legal-section:first-child { padding-block-start:.72rem; }
.legal-section h2 { display:grid; grid-template-columns:auto minmax(0,1fr); gap:.65rem; align-items:baseline; margin-bottom:.65rem; scroll-margin-top:calc(var(--legal-header-height) + 1.05rem); font:600 clamp(1.42rem,2.6vw,2.15rem)/1.1 var(--street-font-display); }
.legal-section h2 span { color:var(--street-accent-ink); font:800 .75rem/1 var(--street-font-body); font-variant-numeric:tabular-nums; }
.legal-copy { display:grid; gap:.7rem; color:var(--street-text-muted); font-size:clamp(.92rem,1.35vw,1rem); line-height:1.66; overflow-wrap:anywhere; }
.legal-copy a:not(.street-action),.legal-related a { display:inline-flex; align-items:center; justify-self:start; width:fit-content; min-height:44px; color:var(--street-accent-ink); font-weight:700; text-decoration:underline; text-underline-offset:.2em; }
.legal-copy .street-action { justify-self:start; }
.legal-services { display:grid; gap:.55rem; list-style:disc; padding-inline-start:1.3rem; }
.legal-facts > div { display:grid; grid-template-columns:minmax(5rem,.4fr) minmax(0,1fr); align-items:center; gap:.6rem; border-top:1px solid var(--street-border); }
.legal-facts dt,.legal-services strong { color:var(--street-text); font-weight:750; }
.legal-policy { display:grid; gap:.35rem; padding-block:.5rem; }
.legal-policy h3 { color:var(--street-text); font-size:.9rem; font-weight:780; }
.legal-policy-text { white-space:pre-line; }
.legal-support { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.65rem 1rem; padding:1rem 0; border-block:1px solid var(--street-border); }
.legal-support h2 { font:600 var(--street-type-h4)/1.15 var(--street-font-display); }
.legal-support p { margin-top:.2rem; color:var(--street-text-muted); font-size:.85rem; }
.legal-related { display:flex; flex-wrap:wrap; gap:0 .95rem; padding-top:1rem; font-size:.82rem; }
.legal-related h2 { flex-basis:100%; font-size:.92rem; font-weight:750; }
@media(max-width:759px) {
  .legal-document { --legal-header-height:4rem; }
  .legal-introduction h1 { font-size:clamp(1.9rem,7.8vw,2.6rem); }
  .legal-workspace { grid-template-columns:minmax(0,1fr); gap:1.12rem; }
  .legal-sidebar { position:static; }
  .legal-directory { padding-block:0; }
  .legal-directory summary { display:flex; align-items:center; justify-content:space-between; gap:.5rem; min-height:46px; cursor:pointer; list-style:none; }
  .legal-directory summary::-webkit-details-marker { display:none; }
  .legal-directory[open] summary .iconify { rotate:180deg; }
  .legal-directory[open] nav { border-top:1px solid var(--street-border); padding-block:.25rem; }
}
</style>
