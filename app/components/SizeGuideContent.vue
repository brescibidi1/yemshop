<script setup lang="ts">
import type { gsap } from 'gsap'
import { sizeGuideSections, type SizeGuideSection } from '~/composables/useShopSizeGuide'

const selected = defineModel<SizeGuideSection>({ required: true })
const props = defineProps<{ product?: string }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const tabs = useId()
const root = useTemplateRef<HTMLElement>('root')
const panel = useTemplateRef<HTMLElement>('panel')
const whatsapp = useShopWhatsApp()
const store = useStorefrontSettings()
const contact = computed(() => whatsapp.value
  ? whatsapp.value + '?text=' + encodeURIComponent(t(props.product ? 'assistance.guide.productMessage' : 'assistance.guide.message', { product: props.product }))
  : '')
const counts = { sneakers: 4, heels: 3, shirts: 3, caps: 3 }
let motion: gsap.Context | undefined

function switchTab(event: KeyboardEvent) {
  const index = sizeGuideSections.indexOf(selected.value)
  const last = sizeGuideSections.length - 1
  const next = ({ ArrowLeft: (index + last) % (last + 1), ArrowRight: (index + 1) % (last + 1), Home: 0, End: last } as Record<string, number>)[event.key]
  const section = next === undefined ? undefined : sizeGuideSections[next]
  if (!section) return
  event.preventDefault()
  selected.value = section
  document.getElementById(tabs + '-' + section)?.focus()
}

onMounted(() => { if (root.value && $gsap) motion = $gsap.context(() => {}, root.value) })
watch(selected, () => {
  const target = panel.value?.querySelector('.size-guide-instructions')
  if (target && motion && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    motion.add(() => $gsap.from(target, { opacity: .64, y: 4, duration: .2, overwrite: true, clearProps: 'opacity,transform' }))
  }
}, { flush: 'post' })
onUnmounted(() => motion?.revert())
</script>

<template>
  <div ref="root" class="size-guide-body">
    <nav class="size-guide-tabs" role="tablist" :aria-label="t('assistance.guide.categories')" @keydown="switchTab">
      <button v-for="section in sizeGuideSections" :id="tabs + '-' + section" :key="section" type="button" role="tab"
        :tabindex="selected === section ? 0 : -1" :aria-selected="selected === section" :aria-controls="tabs + '-panel'" @click="selected = section">
        {{ t('assistance.guide.name.' + section) }}
      </button>
    </nav>
    <div :id="tabs + '-panel'" ref="panel" class="size-guide-grid" role="tabpanel" :aria-labelledby="tabs + '-' + selected" tabindex="0">
      <figure class="size-guide-figure">
        <SizeGuideDiagram :section="selected" />
        <figcaption>{{ t('assistance.guide.caption.' + selected) }}</figcaption>
      </figure>
      <div class="size-guide-instructions">
        <h3>{{ t('assistance.guide.heading.' + selected) }}</h3>
        <ol>
          <li v-for="step in counts[selected]" :key="step">{{ t('assistance.guide.steps.' + selected + '.' + (step - 1)) }}</li>
        </ol>
      </div>
    </div>
    <aside class="size-guide-help">
      <div><strong>{{ t('assistance.guide.help') }}</strong><p>{{ t(contact || store?.email ? 'assistance.guide.helpCopy' : 'assistance.guide.helpOffline') }}</p></div>
      <a v-if="contact" :href="contact" class="street-action" data-size="small" target="_blank" rel="noopener noreferrer"><WhatsAppLogo />{{ t('assistance.whatsapp') }}</a>
      <a v-else-if="store?.email" :href="'mailto:' + store.email" class="street-action" data-size="small">{{ t('assistance.email') }}</a>
    </aside>
  </div>
</template>

<style scoped>
.size-guide-body { display:grid; gap:1rem; }
.size-guide-tabs { position:sticky; top:0; z-index:1; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.25rem; padding:.28rem; border-radius:.65rem; background:var(--street-sand); }
.size-guide-tabs button { min-height:44px; min-width:0; padding:.25rem; color:var(--street-text); font-size:.8rem; font-weight:750; border-radius:.42rem; }
.size-guide-tabs button[aria-selected=true] { background:var(--street-black); color:var(--street-cream); }
.size-guide-grid { display:grid; grid-template-columns:minmax(0, .96fr) minmax(0,1.04fr); gap:clamp(.85rem,3vw,1.75rem); align-items:center; }
.size-guide-figure { border-radius:.55rem; background:var(--street-page); padding:.45rem .65rem .6rem; }
.size-guide-figure :deep(svg) { max-height:230px; }
.size-guide-figure figcaption { text-align:center; color:var(--street-text-muted); font-size:.75rem; }
.size-guide-instructions h3 { font:600 clamp(1.25rem,2.4vw,1.65rem)/1.12 var(--street-font-display); margin-bottom:.7rem; }
.size-guide-instructions ol { display:grid; gap:.55rem; counter-reset:measure-step; }
.size-guide-instructions li { display:grid; grid-template-columns:1.5rem 1fr; gap:.45rem; color:var(--street-text-muted); font-size:.86rem; line-height:1.45; }
.size-guide-instructions li::before { counter-increment:measure-step; content:counter(measure-step,decimal-leading-zero); color:var(--street-accent-ink); font-weight:800; }
.size-guide-help { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.65rem 1rem; padding:.75rem 0 0; border-top:1px solid var(--street-border); }
.size-guide-help p { color:var(--street-text-muted); font-size:.82rem; }
@media(max-width:650px) {
  .size-guide-grid { grid-template-columns:1fr; gap:.9rem; }
  .size-guide-figure :deep(svg) { max-height:182px; }
  .size-guide-tabs button { font-size:clamp(.63rem,2.9vw,.8rem); }
}
</style>
