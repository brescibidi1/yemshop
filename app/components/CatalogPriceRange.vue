<script setup lang="ts">
import type { PriceBounds } from '~/utils/catalog'

const props = defineProps<{ bounds: PriceBounds; min?: number; max?: number }>()
const emit = defineEmits<{ change: [min: number, max: number] }>()
const { t, formatPrice } = useShopText()
const preview = ref<[number, number]>()
const low = computed(() => preview.value?.[0] ?? props.min ?? props.bounds.min)
const high = computed(() => preview.value?.[1] ?? props.max ?? props.bounds.max)
watch(() => [props.min, props.max, props.bounds], () => { preview.value = undefined })
const span = computed(() => Math.max(1, props.bounds.max - props.bounds.min))
const labels = computed(() => [t('collections.minPrice'), t('collections.maxPrice')])
const values = computed(() => [low.value, high.value])
const activeThumb = ref(1)

function update(index: number, raw: number, commit = true) {
  const value = Number.isFinite(raw) ? Math.round(raw) : index === 0 ? props.bounds.min : props.bounds.max
  const min = index === 0 ? Math.max(props.bounds.min, Math.min(high.value, value)) : low.value
  const max = index === 1 ? Math.min(props.bounds.max, Math.max(low.value, value)) : high.value
  preview.value = [min, max]
  if (commit) emit('change', min, max)
}

function commit(index: number, field: HTMLInputElement) {
  update(index, field.valueAsNumber)
  nextTick(() => { field.value = String(values.value[index]) })
}

function pick(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0 || event.target instanceof HTMLInputElement) return
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const inset = 14
  const value = props.bounds.min + (event.clientX - box.left - inset) / Math.max(1, box.width - inset * 2) * span.value
  const midpoint = (low.value + high.value) / 2
  activeThumb.value = value < midpoint ? 0 : 1
  update(activeThumb.value, value)
}
</script>

<template>
  <div class="price-range">
    <div class="price-track" :style="{ '--low': (low - bounds.min) / span * 100 + '%', '--high': (high - bounds.min) / span * 100 + '%' }" @pointerdown="pick">
      <span class="price-rail" aria-hidden="true" />
      <input v-for="(value, index) in values" :key="index" type="range" :aria-label="labels[index]" :aria-valuetext="formatPrice(value)" :min="bounds.min" :max="bounds.max" step="1" :value="value" :style="{ zIndex: activeThumb === index ? 2 : 1 }" @focus="activeThumb = index" @input="update(index, ($event.target as HTMLInputElement).valueAsNumber, false)" @change="update(index, ($event.target as HTMLInputElement).valueAsNumber)">
    </div>
    <div class="price-fields">
      <label v-for="(value, index) in values" :key="index">
        <span>{{ labels[index] }}</span>
        <span class="price-field">
          <input type="number" inputmode="numeric" :min="bounds.min" :max="bounds.max" :value="value" @change="commit(index, $event.target as HTMLInputElement)" @keydown.enter.prevent="($event.target as HTMLInputElement).blur()">
          <span aria-hidden="true">FCFA</span>
        </span>
      </label>
    </div>
    <p class="price-feedback">{{ formatPrice(low) }} – {{ formatPrice(high) }}</p>
  </div>
</template>

<style scoped>
.price-track { position:relative; height:44px; touch-action:pan-y; }
.price-rail { position:absolute; inset:calc(50% - 1.5px) 14px auto; height:3px; border-radius:8px; background:linear-gradient(to right,#595358 var(--low),var(--street-accent) var(--low) var(--high),#595358 var(--high)); }
.price-track input { appearance:none; pointer-events:none; position:absolute; inset:0; width:100%; height:100%; background:transparent; outline:0; }
.price-track input::-webkit-slider-thumb { appearance:none; pointer-events:auto; width:28px; height:28px; border:0; border-radius:50%; background:radial-gradient(circle,var(--street-cream) 5px,var(--street-accent) 5.5px 7.5px,transparent 8px); cursor:ew-resize; }
.price-track input::-moz-range-thumb { pointer-events:auto; width:28px; height:28px; border:0; border-radius:50%; background:radial-gradient(circle,var(--street-cream) 5px,var(--street-accent) 5.5px 7.5px,transparent 8px); cursor:ew-resize; }
.price-track input:is(:focus-visible,:active)::-webkit-slider-thumb { box-shadow:inset 0 0 0 1.5px var(--street-focus); }
.price-track input:is(:focus-visible,:active)::-moz-range-thumb { box-shadow:inset 0 0 0 1.5px var(--street-focus); }
.price-fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.45rem; }
.price-fields label { display:grid; min-width:0; gap:.28rem; font-size:.72rem; color:var(--street-text-muted); }
.price-field { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:.18rem; min-width:0; min-height:44px; padding-inline:.42rem; border-radius:.45rem; box-shadow:inset 0 0 0 1px var(--street-border); background:var(--street-surface); }
.price-field:focus-within { box-shadow:inset 0 0 0 2px var(--street-focus); }
.price-field > span { font-size:.61rem; line-height:1; font-weight:650; }
.price-fields input { appearance:textfield; min-width:0; width:100%; min-height:44px; color:var(--street-text); font:650 .84rem/1 var(--street-font-body); font-variant-numeric:tabular-nums; outline:none; }
.price-fields input::-webkit-inner-spin-button,.price-fields input::-webkit-outer-spin-button { appearance:none; }
@media(max-width:1023px) { .price-fields input { font-size:16px; } }
.price-feedback { margin-top:.45rem; color:var(--street-text-muted); font-size:.73rem; font-variant-numeric:tabular-nums; }
</style>
