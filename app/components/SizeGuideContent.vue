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
const illustrations = {
  sneakers: { file: 'sneakers', height: 601, steps: 4 },
  heels: { file: 'heels', height: 640, steps: 3 },
  shirts: { file: 'tshirt', height: 640, steps: 3 },
  caps: { file: 'cap', height: 640, steps: 3 },
} satisfies Record<SizeGuideSection, { file: string; height: number; steps: number }>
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

onMounted(() => {
  if (root.value && $gsap) motion = $gsap.context(() => {}, root.value)
  panel.value?.querySelectorAll<HTMLImageElement>('img[data-illustration]').forEach(image => { void image.decode().catch(() => {}) })
})
watch(selected, () => {
  const image = panel.value?.querySelector<HTMLImageElement>('[data-illustration="' + selected.value + '"]')
  if (image?.complete && image.naturalWidth && motion && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    motion.add(() => $gsap.fromTo(image, { opacity: .8 }, { opacity: 1, duration: .18, ease: 'power1.out', overwrite: true, clearProps: 'opacity' }))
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
      <div class="size-guide-visual">
        <img v-for="section in sizeGuideSections" v-show="section === selected" :key="section" :data-illustration="section"
          :src="'/images/size-guide/' + illustrations[section].file + '.webp'" :alt="t('assistance.guide.illustration.' + section)"
          width="960" :height="illustrations[section].height" decoding="async" :fetchpriority="section === selected ? 'auto' : 'low'">
      </div>
      <div class="size-guide-instructions">
        <div v-for="section in sizeGuideSections" :key="section" class="size-guide-steps" :data-current="section === selected">
          <h3>{{ t('assistance.guide.heading.' + section) }}</h3>
          <ol>
            <li v-for="step in illustrations[section].steps" :key="step">{{ t('assistance.guide.steps.' + section + '.' + (step - 1)) }}</li>
          </ol>
        </div>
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
.size-guide-visual { display:grid; place-items:center; aspect-ratio:3/2; min-width:0; }
.size-guide-visual img { grid-area:1/1; display:block; width:100%; height:auto; object-fit:contain; border-radius:var(--street-radius-media); }
.size-guide-instructions { display:grid; }
.size-guide-steps { grid-area:1/1; }
.size-guide-steps[data-current="false"] { visibility:hidden; }
.size-guide-instructions h3 { font:600 clamp(1.25rem,2.4vw,1.65rem)/1.12 var(--street-font-display); margin-bottom:.7rem; }
.size-guide-instructions ol { display:grid; gap:.55rem; counter-reset:measure-step; }
.size-guide-instructions li { display:grid; grid-template-columns:1.5rem 1fr; gap:.45rem; color:var(--street-text-muted); font-size:.86rem; line-height:1.45; }
.size-guide-instructions li::before { counter-increment:measure-step; content:counter(measure-step,decimal-leading-zero); color:var(--street-accent-ink); font-weight:800; }
.size-guide-help { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:.65rem 1rem; padding:.75rem 0 0; border-top:1px solid var(--street-border); }
.size-guide-help p { color:var(--street-text-muted); font-size:.82rem; }
@media(max-width:650px) {
  .size-guide-grid { grid-template-columns:1fr; gap:.9rem; }
  .size-guide-visual { width:min(100%,27rem); justify-self:center; }
  .size-guide-steps[data-current="false"] { display:none; }
  .size-guide-tabs button { font-size:clamp(.63rem,2.9vw,.8rem); }
}
</style>
