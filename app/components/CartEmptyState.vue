<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

const props = withDefaults(defineProps<{ quick?: boolean; active?: boolean }>(), { active: true })
const { t } = useI18n()
const emit = defineEmits<{ navigate: [event: MouseEvent] }>()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const illustrations = import.meta.glob<string>('/app/assets/images/empty-cart-bag.webp', {
  eager: true, query: '?url', import: 'default',
})
const bag = ref(illustrations['/app/assets/images/empty-cart-bag.webp'])
let context: gsap.Context | undefined
let entrance: gsap.core.Timeline | undefined

function reveal() {
  const element = root.value
  if (!element || !context || !props.active || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  entrance?.revert()
  context.add(() => {
    entrance = $gsap.timeline({ defaults: { ease:'power2.out', clearProps:'transform,opacity' } })
    const art = element.querySelector('.empty-art')
    if (art) entrance.from(art, { y:9, scale:.96, rotation:-2, opacity:.7, duration:.32 }, 0)
    entrance.from('.empty-heading', { y:7, opacity:.65, duration:.24 }, .04)
      .from('.empty-description', { y:5, opacity:.65, duration:.24 }, .09)
      .from('.empty-action', { y:5, opacity:.65, duration:.22 }, .15)
  })
}

onMounted(() => {
  if (!root.value || !$gsap) return
  context = $gsap.context(() => {}, root.value)
  reveal()
})
watch(() => props.active, reveal, { flush:'post' })
onUnmounted(() => context?.revert())
</script>

<template>
  <div ref="root" class="cart-empty-state" :data-quick="quick || undefined">
    <img v-if="bag" class="empty-art" :src="bag" alt="" width="280" height="280" @error="bag = undefined">
    <component :is="quick ? 'h3' : 'h1'" class="empty-heading">{{ t(quick ? 'cart.emptyTitle' : 'cart.emptyPageTitle') }}</component>
    <p class="empty-description">{{ t(quick ? 'cart.emptyCopy' : 'cart.emptyPageCopy') }}</p>
    <NuxtLink v-slot="{ href, navigate }" :to="storefront.collections" custom>
      <a :href="href" class="empty-action" @click="emit('navigate', $event); navigate($event)">
        {{ t('cart.explore') }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" />
      </a>
    </NuxtLink>
  </div>
</template>

<style scoped>
.cart-empty-state { display:grid; justify-items:center; gap:.78rem; text-align:center; padding-block:clamp(1.45rem,5vw,3.25rem); }
.empty-art { width:clamp(10rem,23vw,16rem); height:auto; object-fit:contain; }
.empty-heading { font:600 clamp(1.75rem,3.4vw,2.65rem)/1.08 var(--street-font-display); text-wrap:balance; }
.empty-heading::after { content:''; display:block; width:1.85rem; height:3px; margin:.65rem auto 0; transform:skewX(-24deg); background:var(--street-accent); }
.empty-description { max-width:48ch; color:var(--street-text-muted); font-size:clamp(.875rem,1.4vw,1rem); line-height:1.5; text-wrap:pretty; }
.empty-action { display:inline-flex; align-items:center; justify-content:center; gap:.55rem; min-height:47px; margin-top:.22rem; padding:.5rem 1rem; border-radius:.6rem; background:var(--street-action); color:var(--street-on-action); font-weight:750; font-size:.86rem; }
.empty-action:hover { background:var(--street-action-hover); }
[data-quick] { margin:auto; padding:1.25rem .25rem; }
[data-quick] .empty-art { width:clamp(8.5rem,42vw,11rem); }
[data-quick] .empty-heading { max-width:19ch; font-size:clamp(1.45rem,6vw,1.9rem); }
[data-quick] .empty-heading::after { display:none; }
[data-quick] .empty-description { max-width:33ch; font-size:.875rem; }
</style>
