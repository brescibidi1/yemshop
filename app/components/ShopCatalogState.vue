<script setup lang="ts">
const props = withDefaults(defineProps<{
  state: 'category' | 'catalog' | 'search' | 'filters' | 'selection' | 'failure' | 'loading'
  compact?: boolean
  hasCategories?: boolean
}>(), { compact: false, hasCategories: true })
const { t } = useI18n()
const icons = {
  category: 'ph:package',
  catalog: 'ph:shopping-bag',
  search: 'ph:magnifying-glass-minus',
  filters: 'ph:sliders-horizontal',
  selection: 'ph:t-shirt',
  failure: 'ph:warning-circle',
  loading: 'ph:circle-notch',
}
const title = computed(() => t('catalogStates.' + props.state + '.title'))
const description = computed(() => t(props.state === 'catalog' && !props.hasCategories
  ? 'catalogStates.catalog.copyWithoutCategories'
  : 'catalogStates.' + props.state + '.copy'))
</script>

<template>
  <div class="catalog-state" :data-catalog-state="state" :data-compact="compact || undefined">
    <div class="catalog-state-copy" :role="state === 'failure' ? 'alert' : 'status'">
      <span class="catalog-state-symbol"><Icon :name="icons[state]" aria-hidden="true" /></span>
      <component :is="compact || state === 'loading' ? 'p' : 'h2'" class="catalog-state-title">{{ title }}</component>
      <p v-if="state !== 'loading'" class="catalog-state-description">{{ description }}</p>
    </div>
    <div v-if="$slots.default" class="catalog-state-actions"><slot /></div>
    <slot name="discovery" />
  </div>
</template>

<style scoped>
.catalog-state { display:grid; justify-items:center; align-content:center; padding:clamp(1.65rem,4.4vw,3.9rem) .5rem; min-inline-size:0; text-align:center; }
.catalog-state-copy { display:grid; justify-items:center; gap:.55rem; }
.catalog-state-symbol { display:grid; place-items:center; width:3.25rem; height:3.25rem; margin-bottom:.23rem; color:var(--street-accent-ink); background:var(--street-accent-soft); border-radius:50%; }
.catalog-state-symbol .iconify { font-size:1.57rem; }
.catalog-state-title { color:var(--street-text); font:600 var(--street-type-h3)/1.16 var(--street-font-display); text-wrap:balance; }
.catalog-state-description { max-width:40ch; color:var(--street-text-muted); font-size:var(--street-type-small); text-wrap:pretty; }
.catalog-state-actions { display:flex; justify-content:center; flex-wrap:wrap; gap:.5rem; margin-top:1rem; }
.catalog-state[data-compact] { padding:1.05rem .4rem 1.2rem; }
.catalog-state[data-compact] .catalog-state-symbol { width:2.55rem; height:2.55rem; margin-bottom:0; }
.catalog-state[data-compact] .catalog-state-symbol .iconify { font-size:1.23rem; }
.catalog-state[data-compact] .catalog-state-title { font-size:var(--street-type-h4); }
.catalog-state[data-compact] .catalog-state-actions { margin-top:.7rem; }
.catalog-state[data-catalog-state='loading'] .catalog-state-symbol { margin-bottom:.08rem; }
.catalog-state[data-catalog-state='loading'] .catalog-state-title { font:650 var(--street-type-small)/1.45 var(--street-font-body); }
@media(prefers-reduced-motion:no-preference) {
  .catalog-state[data-catalog-state='loading'] .iconify { animation:catalog-loading .82s linear infinite; }
  @keyframes catalog-loading { to { transform:rotate(1turn); } }
}
</style>
