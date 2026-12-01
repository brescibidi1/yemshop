<script setup lang="ts">
import type { gsap } from 'gsap'
import type { ProductDetails } from '~/data/lookbook'
import { storefront } from '~/data/storefront'

const props = defineProps<{ details?: ProductDetails }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const id = useId()
const root = useTemplateRef<HTMLElement>('root')
const rail = useTemplateRef<HTMLElement>('rail')
const indicator = useTemplateRef<HTMLElement>('indicator')
const groups = computed(() => [
  { id:'description', key:'productInformation.description', copy:props.details?.description },
  { id:'specifications', key:'productInformation.specifications', specs:props.details?.specifications },
  { id:'highlights', key:'productInformation.highlights', list:props.details?.highlights },
  { id:'care', key:'productInformation.care', list:props.details?.care },
  { id:'shipping', key:'footer.shipping', copy:props.details?.delivery?.length ? props.details.delivery : [t('shop.confirmation')] },
].filter(group => group.copy?.length || group.list?.length || group.specs?.length))
const selected = ref(groups.value[0]?.id)
const expanded = ref(new Set(props.details?.description?.length ? ['description'] : []))
const wide = ref(false)
let context: gsap.Context | undefined
let media: MediaQueryList | undefined
let motion: MediaQueryList | undefined
let resize: ResizeObserver | undefined
const moves = new WeakMap<Element, gsap.core.Tween>()

function syncIndicator(animate = false) {
  const item = rail.value?.querySelector<HTMLElement>('[aria-selected=true]')
  const line = indicator.value
  if (!item || !line) return
  const left = item.offsetLeft, width = item.offsetWidth
  if (animate && context && !motion?.matches) {
    context.add(() => $gsap.to(line, { x:left, width, duration:.23, overwrite:true, ease:'power2.out' }))
  } else {
    $gsap?.killTweensOf(line)
    line.style.transform = `translateX(${left}px)`
    line.style.width = `${width}px`
  }
}
function syncLayout() {
  wide.value = media?.matches ?? false
  nextTick(() => syncIndicator())
}
function choose(index: number, focus = false) {
  const group = groups.value[index]
  if (!group) return
  selected.value = group.id
  if (focus) rail.value?.querySelectorAll<HTMLElement>('button')[index]?.focus()
}
function keys(event: KeyboardEvent, index: number) {
  const count = groups.value.length
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return
  event.preventDefault()
  choose(event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + count) % count, true)
}
function toggle(group: string) {
  if (expanded.value.has(group)) expanded.value.delete(group)
  else expanded.value.add(group)
}
function clear(element: Element) {
  moves.get(element)?.kill()
  moves.delete(element)
  if (element instanceof HTMLElement) {
    element.style.removeProperty('height')
    element.style.removeProperty('opacity')
    element.style.removeProperty('overflow')
  }
}
function animatePanel(element: Element, done: () => void, enter: boolean) {
  if (!context || motion?.matches || !(element instanceof HTMLElement) || (wide.value && !enter)) { done(); return }
  clear(element)
  const height = element.scrollHeight
  const from = wide.value ? { opacity:.55 } : { height:enter ? 0 : height, overflow:'hidden', opacity:enter ? .6 : 1 }
  const to = wide.value ? { opacity:1 } : { height:enter ? height : 0, opacity:enter ? 1 : .58 }
  context.add(() => {
    moves.set(element, $gsap.fromTo(element, from, { ...to, duration:.22, ease:'power2.out', onComplete:() => { clear(element); done() } }))
  })
}
onMounted(() => {
  if (root.value && $gsap) context = $gsap.context(() => {}, root.value)
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  media = window.matchMedia('(min-width:761px)')
  media.addEventListener('change', syncLayout)
  if (rail.value) {
    resize = new ResizeObserver(() => syncIndicator())
    resize.observe(rail.value)
  }
  syncLayout()
})
watch(selected, () => syncIndicator(true), { flush:'post' })
onUnmounted(() => { resize?.disconnect(); media?.removeEventListener('change', syncLayout); context?.revert() })
</script>

<template>
  <section ref="root" class="product-information" :data-wide="wide || undefined" :aria-label="t('productInformation.title')">
    <div ref="rail" class="product-info-tabs" role="tablist" :aria-label="t('productInformation.title')">
      <button v-for="(group,index) in groups" :id="id + '-tab-' + group.id" :key="group.id" type="button" role="tab" :aria-controls="id + '-panel-' + group.id" :aria-selected="selected === group.id" :tabindex="selected === group.id ? 0 : -1" @click="choose(index)" @keydown="keys($event,index)">{{ t(group.key) }}</button>
      <span ref="indicator" class="product-info-indicator" aria-hidden="true" />
    </div>
    <div class="product-info-content">
      <section v-for="group in groups" :key="group.id" class="product-info-group">
        <h3 class="product-info-accordion"><button :id="id + '-accordion-' + group.id" type="button" :aria-controls="id + '-panel-' + group.id" :aria-expanded="expanded.has(group.id)" @click="toggle(group.id)">
          {{ t(group.key) }} <Icon name="ph:caret-down-bold" aria-hidden="true" />
        </button></h3>
        <Transition :css="false" @enter="(element,done) => animatePanel(element,done,true)" @leave="(element,done) => animatePanel(element,done,false)" @enter-cancelled="clear" @leave-cancelled="clear">
          <div v-show="wide ? selected === group.id : expanded.has(group.id)" :id="id + '-panel-' + group.id" :role="wide ? 'tabpanel' : 'region'" :aria-labelledby="id + (wide ? '-tab-' : '-accordion-') + group.id" :tabindex="wide ? 0 : undefined" class="product-info-panel">
            <div class="product-info-copy">
              <p v-for="paragraph in group.copy" :key="paragraph">{{ paragraph }}</p>
              <dl v-if="group.specs">
                <div v-for="row in group.specs" :key="row.label"><dt>{{ row.label }}</dt><dd>{{ row.value }}</dd></div>
              </dl>
              <ul v-if="group.list">
                <li v-for="item in group.list" :key="item">{{ item }}</li>
              </ul>
              <StreetTextLink v-if="group.id === 'shipping'" :to="storefront.shipping">{{ t('productInformation.deliveryLink') }}</StreetTextLink>
            </div>
          </div>
        </Transition>
      </section>
    </div>
  </section>
</template>

<style scoped>
.product-information { margin-top:clamp(1.65rem,3.2vw,3.1rem); }
.product-info-tabs { display:none; }
.product-info-tabs button,.product-info-accordion button { min-height:48px; font:750 .9rem/1.25 var(--street-font-body); }
.product-info-accordion button { width:100%; display:flex; align-items:center; justify-content:space-between; gap:.6rem; text-align:start; }
.product-info-accordion .iconify { flex:none; font-size:.75rem; transition:rotate .2s ease; }
.product-info-accordion [aria-expanded=true] > .iconify { rotate:180deg; color:var(--street-accent-ink); }
.product-info-group { border-bottom:1px solid var(--street-border); }
.product-info-group:first-child { border-top:1px solid var(--street-border); }
.product-info-copy { max-width:56rem; padding:.18rem 0 1rem; color:var(--street-text-muted); font-size:.89rem; line-height:1.6; }
.product-info-copy p + p { margin-top:.65rem; }
.product-info-copy dl > div { display:grid; align-items:baseline; grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr); gap:.55rem 1rem; padding:.55rem 0; border-bottom:1px solid var(--street-border); }
.product-info-copy dl > div:last-child { border:0; }
.product-info-copy dt { color:var(--street-text); font-weight:740; }
.product-info-copy ul { padding-inline-start:1.15rem; list-style:disc; }
.product-info-copy li::marker { color:var(--street-accent-ink); }
.product-info-copy a { display:inline-flex; align-items:center; min-height:44px; }
[data-wide] .product-info-tabs { position:relative; display:flex; align-items:center; gap:clamp(.6rem,2.4vw,2.25rem); border-block:1px solid var(--street-border); }
[data-wide] .product-info-tabs button { padding-inline:.25rem; color:var(--street-text-muted); }
[data-wide] .product-info-tabs button[aria-selected=true] { color:var(--street-text); }
[data-wide] .product-info-indicator { position:absolute; pointer-events:none; bottom:-1px; inset-inline-start:0; height:3px; background:var(--street-accent); border-radius:3px; }
[data-wide] .product-info-accordion { display:none; }
[data-wide] .product-info-group { border:0; }
[data-wide] .product-info-copy { padding:1.15rem .25rem .2rem; font-size:.94rem; }
@media(prefers-reduced-motion:reduce) { .product-info-accordion .iconify { transition:none; } }
</style>
