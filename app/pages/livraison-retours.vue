<script setup lang="ts">
import type { gsap } from 'gsap'
import { receptionModes } from '~~/shared/store-settings'

const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const whatsapp = useShopWhatsApp()
const store = useStorefrontSettings()
const available = computed(() => receptionModes.filter(mode => store.value?.[mode].enabled))
const icons = { delivery: 'ph:truck', pickup: 'ph:handbag-simple' }
let motion: gsap.Context | undefined

useSeoMeta({ title: () => t('information.shipping.seoTitle'), description: () => t('assistance.shipping.intro') })
onMounted(() => {
  if (!$gsap || !root.value) return
  motion = $gsap.context(() => {
    if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      $gsap.from('[data-assistance-enter]', { y: 8, opacity: .65, duration: .32, stagger: .04, clearProps: 'opacity,transform' })
    }
  }, root.value)
})
onUnmounted(() => motion?.revert())
</script>

<template>
  <main ref="root" class="shipping-guide">
    <header class="shipping-hero" data-retail-surface="dark">
      <div class="street-container shipping-hero-grid">
        <div data-assistance-enter>
          <p class="shipping-kicker">{{ t('assistance.eyebrow') }}</p>
          <h1>{{ t('assistance.shipping.titleStart') }} <em>{{ t('assistance.shipping.titleEnd') }}</em></h1>
          <p class="shipping-intro">{{ t('assistance.shipping.intro') }}</p>
        </div>
        <nav :aria-label="t('assistance.shipping.onThisPage')" data-assistance-enter>
          <a href="#reception"><Icon name="ph:package" aria-hidden="true" />{{ t('assistance.shipping.reception') }}<Icon name="ph:arrow-down" aria-hidden="true" /></a>
          <a href="#retours"><Icon name="ph:arrows-left-right" aria-hidden="true" />{{ t('assistance.returns.title') }}<Icon name="ph:arrow-down" aria-hidden="true" /></a>
        </nav>
      </div>
    </header>

    <div class="street-container shipping-stack">
      <section id="reception" class="shipping-section">
        <h2>{{ t('assistance.shipping.reception') }}</h2>
        <div v-if="available.length" class="shipping-options" :data-single="available.length === 1 || undefined">
          <article v-for="mode in available" :id="mode === 'delivery' ? 'livraison' : 'retrait'" :key="mode" class="shipping-option">
            <span class="shipping-option-icon"><Icon :name="icons[mode]" aria-hidden="true" /></span>
            <div>
              <h3>{{ t('storeSettings.' + mode) }}</h3>
              <p v-if="store?.[mode].information" class="shipping-text">{{ store[mode].information }}</p>
              <p v-else>{{ t('assistance.shipping.' + mode + 'Missing') }}</p>
              <p v-if="mode === 'delivery'" class="shipping-note">{{ t(store?.delivery.information ? 'assistance.shipping.feesConfirmation' : 'assistance.shipping.feesUnspecified') }}</p>
            </div>
          </article>
        </div>
        <p v-else class="shipping-empty">{{ t(store ? 'assistance.shipping.noService' : 'assistance.shipping.unavailable') }}</p>
      </section>

      <section id="retours" class="shipping-section shipping-policy">
        <div><p class="shipping-kicker">{{ t('assistance.shipping.afterOrder') }}</p><h2>{{ t('assistance.returns.title') }}</h2></div>
        <div>
          <p class="shipping-text">{{ store?.returnsInformation || t(whatsapp || store?.email ? 'assistance.returns.ask' : 'assistance.returns.missing') }}</p>
          <p class="shipping-note">{{ t('assistance.returns.rights') }}</p>
        </div>
      </section>

      <section v-if="whatsapp || store?.email" class="shipping-help" data-retail-surface="dark">
        <div>
          <h2>{{ t('assistance.shipping.helpTitle') }}</h2>
          <p>{{ t('assistance.shipping.helpCopy') }}</p>
        </div>
        <div class="shipping-contact">
          <a v-if="whatsapp" :href="whatsapp" target="_blank" rel="noopener noreferrer" class="street-action"><WhatsAppLogo />{{ t('assistance.whatsapp') }}</a>
          <a v-if="store?.email" :href="'mailto:' + store.email" class="street-action" :data-variant="whatsapp ? 'outline' : undefined">{{ t('assistance.email') }}</a>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.shipping-hero { background:var(--street-black); color:var(--street-text); padding-block:clamp(1.35rem,3.3vw,3.1rem); }
.shipping-hero-grid { max-width:76rem; display:grid; grid-template-columns:minmax(0,1fr) minmax(13rem,.43fr); align-items:end; gap:clamp(1rem,5vw,4rem); }
.shipping-kicker { color:var(--street-accent-ink); font-weight:800; font-size:.74rem; letter-spacing:.045em; }
.shipping-kicker::before { content:''; display:inline-block; width:1.25rem; height:2px; margin-right:.55rem; vertical-align:middle; background:var(--street-accent); }
.shipping-hero h1 { font:600 clamp(2.25rem,5vw,4.8rem)/.98 var(--street-font-display); margin-block:.55rem .65rem; }
.shipping-hero h1 em { display:inline-block; color:var(--street-accent); font-style:normal; }
.shipping-intro,.shipping-help p { max-width:48ch; color:var(--street-text-muted); font-size:.93rem; }
.shipping-hero nav { border-top:1px solid var(--street-border); }
.shipping-hero nav a { display:grid; grid-template-columns:1.3rem 1fr auto; align-items:center; gap:.6rem; min-height:46px; border-bottom:1px solid var(--street-border); font-size:.81rem; }
.shipping-hero nav a:hover { color:var(--street-accent-ink); }
.shipping-stack { max-width:76rem; display:grid; gap:clamp(1.3rem,3.8vw,3rem); padding-block:clamp(1.4rem,4vw,3rem); }
.shipping-section,.shipping-option { scroll-margin-top:8rem; }
.shipping-section h2,.shipping-help h2 { font:600 var(--street-type-h3)/1.1 var(--street-font-display); margin-bottom:.7rem; }
.shipping-options { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; }
.shipping-options[data-single] { grid-template-columns:1fr; }
.shipping-option { display:grid; grid-template-columns:auto minmax(0,1fr); gap:.8rem; padding:clamp(.85rem,2vw,1.35rem); border:1px solid var(--street-border); background:var(--street-surface); border-radius:.55rem; }
.shipping-option-icon { display:grid; place-items:center; width:42px; height:42px; border-radius:.5rem; color:var(--street-accent-ink); background:var(--street-accent-soft); font-size:1.35rem; }
.shipping-option h3 { font:750 1.08rem/1.2 var(--street-font-body); margin-bottom:.28rem; }
.shipping-option p,.shipping-policy p,.shipping-empty { color:var(--street-text-muted); font-size:.88rem; }
.shipping-text { white-space:pre-line; overflow-wrap:anywhere; max-width:72ch; }
.shipping-policy { display:grid; grid-template-columns:minmax(0,.6fr) minmax(0,1.4fr); align-items:start; gap:1rem; padding-block:1.25rem; border-block:1px solid var(--street-border); }
.shipping-policy .shipping-kicker { margin-bottom:.35rem; color:var(--street-accent-ink); }
.shipping-note { margin-top:.65rem; }
.shipping-policy .shipping-note,.shipping-option .shipping-note { font-size:.75rem; }
.shipping-help { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; background:var(--street-black); color:var(--street-text); padding:clamp(1rem,3.2vw,2rem); border-inline-start:3px solid var(--street-accent); }
.shipping-help h2 { margin-bottom:.3rem; }
.shipping-contact { display:flex; flex-wrap:wrap; gap:.55rem; }
@media(max-width:660px) {
  .shipping-hero-grid,.shipping-options,.shipping-policy { grid-template-columns:1fr; }
  .shipping-hero-grid { gap:1rem; }
  .shipping-section,.shipping-option { scroll-margin-top:5rem; }
  .shipping-policy { gap:.25rem; padding-block:.9rem; }
}
</style>
