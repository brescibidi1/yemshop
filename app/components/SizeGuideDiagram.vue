<script setup lang="ts">
import type { SizeGuideSection } from '~/composables/useShopSizeGuide'

defineProps<{ section: SizeGuideSection }>()
const { t } = useI18n()
const id = useId()
</script>

<template>
  <svg class="measure-drawing" viewBox="0 0 320 245" role="img" :aria-labelledby="id">
    <title :id="id">{{ t('assistance.guide.diagram.' + section) }}</title>
    <defs>
      <marker :id="id + '-tip'" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0L7 4 0 8Z" fill="var(--street-accent-ink)" />
      </marker>
    </defs>
    <g v-if="section === 'sneakers' || section === 'heels'">
      <path class="measure-wall" d="M45 42V176H282M33 53l12-11M33 75l12-11M33 97l12-11M33 119l12-11M33 141l12-11" />
      <path class="measure-outline" d="M91 42c0 19-7 42-13 58-4 10-5 22 1 32 11 17 33 17 55 19l109 4c15 0 25-6 25-15 0-9-7-13-19-14l-45-4c-21-2-45-15-61-33-12-14-14-29-13-47H91Z" />
      <path class="measure-outline" d="M74 101c-10 5-22 7-27 18-5 12 2 31 16 39 10 6 31 6 48 4l61-3 74 2c15 0 22-8 22-21" />
      <path class="measure-guide" d="M46 166v54m222-77v77" />
      <path class="measure-arrow" d="M49 202h216" :marker-start="'url(#' + id + '-tip)'" :marker-end="'url(#' + id + '-tip)'" />
      <text x="157" y="229" text-anchor="middle">{{ t('assistance.guide.labels.foot') }}</text>
    </g>
    <g v-else-if="section === 'shirts'">
      <path class="measure-outline" d="M113 43l23-12c8 14 39 14 47 0l24 12 61 31-24 48-36-18v107h-98V104l-34 18-24-48 61-31Z" />
      <path class="measure-wall" d="M136 32c3 22 43 22 47 0M110 105l5-52m93 52-3-52M111 201h96" />
      <path class="measure-guide" d="M208 43h78m-78 168h78" />
      <path class="measure-arrow" d="M114 108h90" :marker-start="'url(#' + id + '-tip)'" :marker-end="'url(#' + id + '-tip)'" />
      <path class="measure-arrow" d="M277 46v162" :marker-start="'url(#' + id + '-tip)'" :marker-end="'url(#' + id + '-tip)'" />
      <text x="159" y="129" text-anchor="middle">{{ t('assistance.guide.labels.width') }}</text>
      <text x="291" y="127" text-anchor="middle" transform="rotate(90 291 127)">{{ t('assistance.guide.labels.length') }}</text>
    </g>
    <g v-else>
      <path class="measure-outline" d="M105 151c-23 0-26-35-11-44-5-43 20-75 65-75 47 0 71 32 66 75 16 9 12 44-11 44-8 28-26 45-55 45-26 0-47-16-54-45Z" />
      <path class="measure-wall" d="M125 119c6-4 12-4 18 0m33 0c6-4 12-4 18 0m-36 3-6 24 11 1m-18 17q13 6 26 0" />
      <path class="measure-guide" d="M90 97c-29-10-19-20 11-25 36-7 82-7 118 0 31 5 42 15 10 25" />
      <path class="measure-arrow" d="M92 99c36 15 106 15 137 0" :marker-start="'url(#' + id + '-tip)'" :marker-end="'url(#' + id + '-tip)'" />
      <text x="160" y="228" text-anchor="middle">{{ t('assistance.guide.labels.head') }}</text>
    </g>
  </svg>
</template>

<style scoped>
.measure-drawing { width:100%; height:auto; display:block; }
.measure-outline,.measure-wall,.measure-guide,.measure-arrow { fill:none; stroke-linecap:round; stroke-linejoin:round; }
.measure-outline { stroke:var(--street-text); stroke-width:2.1; }
.measure-wall { stroke:var(--street-stone); stroke-width:1.2; }
.measure-guide { stroke:var(--street-accent-ink); stroke-width:1.15; stroke-dasharray:4 4; }
.measure-arrow { stroke:var(--street-accent-ink); stroke-width:1.8; }
text { fill:var(--street-accent-ink); font:700 11px var(--street-font-body); }
</style>
