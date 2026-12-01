<script setup lang="ts">
defineProps<{
  filters: { key: string; label: string; options: { value: string; label: string }[] }[]
  values: Record<string, string>
}>()
const emit = defineEmits<{ change: [key: string, value: string] }>()
const swatches: Record<string, string> = { Noir: '#232020', 'Crème et orange': 'linear-gradient(140deg,#f4dfbd 50%,#e85d26 50%)' }
</script>

<template>
  <div class="filter-groups">
    <details v-for="filter in filters" :key="filter.key" open>
      <summary>
        {{ filter.label }}
        <span v-if="values[filter.key]" class="filter-selected" aria-hidden="true" />
        <Icon name="ph:caret-down" aria-hidden="true" />
      </summary>
      <div class="filter-options" :class="{ 'filter-options-rows': ['prix','couleur','disponibilite'].includes(filter.key) }" role="group" :aria-label="filter.label">
        <button v-for="item in filter.options" :key="item.value" type="button" :aria-pressed="(values[filter.key] || '') === item.value" @click="emit('change', filter.key, item.value)">
          <span v-if="filter.key === 'couleur' && swatches[item.value]" class="filter-swatch" :style="{ background: swatches[item.value] }" aria-hidden="true" />
          {{ item.label }}
          <Icon v-if="['prix','couleur','disponibilite'].includes(filter.key) && (values[filter.key] || '') === item.value" name="ph:check-bold" aria-hidden="true" />
        </button>
      </div>
    </details>
  </div>
</template>

<style scoped>
.filter-groups details { border-top:1px solid #ddd7d1; padding-bottom:.75rem; }
.filter-groups summary { display:flex; align-items:center; gap:.4rem; min-height:48px; cursor:pointer; font:650 1.04rem/1.3 var(--street-font-body); list-style:none; }
.filter-groups summary::-webkit-details-marker { display:none; }
.filter-groups summary > .iconify { margin-left:auto; }
.filter-groups details[open] summary > .iconify { rotate:180deg; }
.filter-selected { width:.45rem; height:.45rem; border-radius:50%; background:var(--street-accent); }
.filter-options { display:flex; flex-wrap:wrap; gap:.35rem; }
.filter-options button { display:flex; min-height:44px; align-items:center; justify-content:center; gap:.45rem; min-width:44px; padding:.2rem .62rem; border-radius:7px; background:#f4f1ee; font-size:.82rem; text-align:left; }
.filter-options button:hover { background:#eee6df; }
.filter-options button[aria-pressed=true] { background:var(--street-accent-soft); color:var(--street-accent-ink); box-shadow:inset 0 0 0 1px var(--street-accent-ink); }
.filter-options-rows { display:grid; gap:.2rem; }
.filter-options-rows button { justify-content:start; background:transparent; }
.filter-options-rows button[aria-pressed=true] { color:var(--street-accent-ink); background:#fff0e7; }
.filter-options-rows button .iconify { margin-left:auto; }
.filter-swatch { width:1.05rem; height:1.05rem; border-radius:50%; border:1px solid #7775; flex:none; }
</style>
