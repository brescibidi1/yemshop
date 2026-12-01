<script setup lang="ts">
import type { gsap } from 'gsap'
import type { CatalogFilters, FacetKey, PriceBounds } from '~/utils/catalog'

defineProps<{
  filters: { key: FacetKey; label: string; options: { value: string; label: string }[] }[]
  values: CatalogFilters
  bounds: PriceBounds
  categoryCounts?: Readonly<Record<string, number>>
}>()
const emit = defineEmits<{ change: [values: CatalogFilters] }>()
const { t } = useI18n()
const id = useId()
const root = useTemplateRef<HTMLElement>('root')
const { $gsap } = useNuxtApp()
let context: gsap.Context | undefined
let reducedMotion: MediaQueryList | undefined

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  if ($gsap && root.value) context = $gsap.context(() => {}, root.value)
})
onUnmounted(() => context?.revert())
const collapsed = ref(new Set<string>())
const swatches: Record<string, string> = {
  Noir: '#151416', Blanc: '#fff', Crème: '#f2e3d2',
  'Crème et orange': 'linear-gradient(135deg,#f4dfbd 50%,#ff5a00 50%)',
}
function toggle(key: string, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement
  const body = button.parentElement?.nextElementSibling as HTMLElement | undefined
  const chevron = button.querySelector('.filter-chevron')
  const opening = collapsed.value.has(key)
  const height = body?.getBoundingClientRect().height
  const rotation = chevron && context ? Number($gsap.getProperty(chevron, 'rotation')) : 0
  if (opening) collapsed.value.delete(key)
  else collapsed.value.add(key)

  if (!context || reducedMotion?.matches || !body || height === undefined) return
  context.add(() => {
    $gsap.fromTo(body, { height, overflow: 'clip' }, {
      height: opening ? body.firstElementChild?.getBoundingClientRect().height ?? 0 : 0,
      duration: .23, ease: 'power2.inOut', overwrite: true, clearProps: 'height,overflow',
    })
    if (chevron) $gsap.fromTo(chevron, { rotation }, {
      rotation: opening ? 180 : 0, duration: .23, ease: 'power2.inOut', overwrite: true, clearProps: 'transform',
    })
  })
}

function choose(key: FacetKey, value: string | undefined, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement
  emit('change', { [key]: value })
  if (!context || reducedMotion?.matches) return
  context.add(() => {
    $gsap.fromTo(button, { scale: .96 }, { scale: 1, duration: .18, ease: 'power2.out', overwrite: true, clearProps: 'transform' })
  })
}
</script>

<template>
  <div ref="root" class="filter-groups" :data-sidebar="categoryCounts ? '' : undefined">
    <section v-if="bounds.max > bounds.min">
      <h3><button type="button" :aria-expanded="!collapsed.has('prix')" :aria-controls="id + '-prix'" @click="toggle('prix', $event)">{{ t('shop.priceFilter') }} <Icon class="filter-chevron" name="ph:caret-down-bold" aria-hidden="true" /></button></h3>
      <div :id="id + '-prix'" class="filter-content" :data-open="!collapsed.has('prix')" :inert="collapsed.has('prix')">
        <div><CatalogPriceRange :bounds="bounds" :min="values.min" :max="values.max" @change="(min, max) => emit('change', { min, max })" /></div>
      </div>
    </section>
    <section v-for="filter in filters" :key="filter.key">
      <h3><button type="button" :aria-expanded="!collapsed.has(filter.key)" :aria-controls="id + '-' + filter.key" @click="toggle(filter.key, $event)">
        {{ filter.label }} <span v-if="values[filter.key]" class="filter-selected" aria-hidden="true" /><Icon class="filter-chevron" name="ph:caret-down-bold" aria-hidden="true" />
      </button></h3>
      <div :id="id + '-' + filter.key" class="filter-content" :data-open="!collapsed.has(filter.key)" :inert="collapsed.has(filter.key)">
        <div>
          <div class="filter-options" :data-kind="filter.key" role="group" :aria-label="filter.label">
            <button v-for="item in filter.options" :key="item.value" type="button" :aria-pressed="values[filter.key] === item.value" @click="choose(filter.key, values[filter.key] === item.value ? undefined : item.value, $event)">
              <span v-if="filter.key === 'couleur' && swatches[item.value]" class="filter-swatch" :style="{ background: swatches[item.value] }" aria-hidden="true" />
              <span v-if="filter.key === 'famille'" class="filter-check" aria-hidden="true"><Icon v-if="values[filter.key] === item.value" name="ph:check-bold" /></span>
              <span class="filter-option-label">{{ item.label }}</span>
              <span v-if="filter.key === 'famille' && categoryCounts" class="filter-category-count">{{ categoryCounts[item.value] ?? 0 }}</span>
              <Icon v-if="filter.key === 'couleur' && values[filter.key] === item.value" name="ph:check-bold" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.filter-groups > section { border-top:1px solid var(--street-border); }
.filter-groups h3 button { width:100%; display:flex; align-items:center; gap:.4rem; min-height:44px; text-align:start; font:750 .93rem/1.3 var(--street-font-body); }
.filter-chevron { flex:none; margin-inline-start:auto; font-size:.75rem; color:var(--street-text-muted); }
.filter-groups [aria-expanded=true] .filter-chevron { transform:rotate(180deg); }
.filter-selected { width:.38rem; height:.38rem; border-radius:50%; background:var(--street-accent); }
.filter-content[data-open=false] { height:0; overflow:clip; }
.filter-content > div { display:flow-root; min-width:0; padding:.2rem .16rem .68rem; }
.filter-options { display:flex; flex-wrap:wrap; gap:.28rem; min-width:0; }
.filter-options button { display:flex; min-height:44px; align-items:center; justify-content:center; gap:.35rem; min-width:44px; max-width:100%; padding:.16rem .46rem; border-radius:.45rem; background:var(--street-surface-subtle); font:650 .78rem/1.2 var(--street-font-body); text-align:start; transition:background-color .15s ease; }
.filter-options button:hover { background:var(--street-action-quiet-hover); }
.filter-options button[aria-pressed=true] { background:var(--street-accent); color:var(--street-black); }
.filter-options button:active { background:var(--street-action-pressed); color:white; }
.filter-options[data-kind=famille] { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,6rem),1fr)); }
.filter-options[data-kind=famille] button { min-width:0; justify-content:start; background:transparent; gap:.4rem; padding-inline:.1rem; overflow-wrap:break-word; }
.filter-options[data-kind=famille] button[aria-pressed=true] { color:var(--street-accent-ink); }
.filter-option-label { min-width:0; overflow-wrap:break-word; }
.filter-check,.filter-swatch { display:grid; place-items:center; width:1rem; height:1rem; font-size:.72rem; border:1px solid var(--street-control-border); flex:none; }
.filter-check { border-radius:.24rem; }
[aria-pressed=true] .filter-check { background:var(--street-accent); border-color:var(--street-accent); color:var(--street-black); }
.filter-swatch { border-radius:50%; }
[aria-pressed=true] .filter-swatch { outline:1px solid currentColor; outline-offset:2px; }
.filter-options:is([data-kind=pointure],[data-kind=taille]) button { position:relative; isolation:isolate; background:transparent; }
.filter-options:is([data-kind=pointure],[data-kind=taille]) button::before { content:''; position:absolute; z-index:-1; inset:3px 1px; border-radius:.42rem; background:var(--street-surface-subtle); }
.filter-options:is([data-kind=pointure],[data-kind=taille]) button:hover::before { background:var(--street-action-quiet-hover); }
.filter-options:is([data-kind=pointure],[data-kind=taille]) button[aria-pressed=true]::before { background:var(--street-accent); }
.filter-groups :focus-visible { outline:2px solid var(--street-focus); outline-offset:-2px; }
[data-sidebar] .filter-options[data-kind=famille] { grid-template-columns:minmax(0,1fr); gap:0; }
[data-sidebar] .filter-options[data-kind=famille] button { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:.55rem; padding-inline:.45rem; }
[data-sidebar] .filter-options[data-kind=famille] button:is(:hover,[aria-pressed=true]) { background:var(--street-surface); }
.filter-category-count { color:var(--street-text-muted); font-variant-numeric:tabular-nums; text-align:end; }
[data-sidebar] .filter-options[data-kind=pointure] { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); }
[data-sidebar] .filter-options[data-kind=pointure] button { padding-inline:.2rem; }
@media(prefers-reduced-motion:reduce) { .filter-options button { transition:none; } }
</style>
