<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

defineProps<{ quick?: boolean }>()
const { t } = useI18n()
const emit = defineEmits<{ navigate: [] }>()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const art = useTemplateRef<HTMLElement>('art')
// Set this path when the transparent YEM/SHOP bag artwork is supplied.
const bagIllustration = ref<string>()
let context: gsap.Context | undefined
onMounted(() => {
  if (!root.value || !art.value || !$gsap) return
  context = $gsap.context(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    $gsap.from(art.value, { y:10, rotation:-3, opacity:.5, duration:.33, ease:'power2.out', clearProps:'transform,opacity' })
  }, root.value)
})
onUnmounted(() => context?.revert())
</script>

<template>
  <div ref="root" class="cart-empty-state" :data-quick="quick || undefined">
    <div class="empty-copy">
      <h2>{{ t('cart.emptyTitle') }}</h2>
      <p>{{ t('cart.emptyCopy') }}</p>
      <NuxtLink :to="storefront.collections" @click="emit('navigate')">{{ t('cart.explore') }} <Icon name="ph:arrow-up-right-bold" aria-hidden="true" /></NuxtLink>
    </div>
    <div ref="art" class="empty-art" aria-hidden="true">
      <img v-if="bagIllustration" :src="bagIllustration" alt="" @error="bagIllustration = undefined">
      <img v-else src="/images/yem-shop-logo.png" alt="" class="empty-brand">
    </div>
  </div>
</template>

<style scoped>
.cart-empty-state { display:grid; grid-template-columns:1fr .85fr; gap:clamp(1rem,6vw,5rem); align-items:center; padding-block:clamp(1rem,4vw,3rem); }
.empty-copy { display:grid; justify-items:start; gap:.8rem; }
.empty-copy h2 { font:600 clamp(2rem,5vw,4.6rem)/1.02 var(--street-font-display); max-width:13ch; }
.empty-copy p { color:var(--street-text-muted); max-width:34ch; }
.empty-copy a { display:flex; align-items:center; justify-content:center; gap:.6rem; min-height:44px; padding:.5rem 1rem; border-radius:.55rem; background:var(--street-action); color:var(--street-on-action); font-weight:750; font-size:.84rem; }
.empty-copy a:hover { background:var(--street-action-hover); }
.empty-art { display:grid; place-items:center; background:var(--street-black); border-radius:.9rem; min-height:clamp(6rem,21vw,17rem); padding:1rem; }
.empty-art img { max-height:17rem; object-fit:contain; }
.empty-art .empty-brand { width:min(80%,17rem); }
[data-quick] { grid-template-columns:1fr; margin:auto; padding:1rem; max-width:26rem; }
[data-quick] .empty-copy { grid-row:2; text-align:center; justify-items:center; }
[data-quick] .empty-copy h2 { font-size:clamp(1.9rem,6vw,2.65rem); }
[data-quick], [data-quick] .empty-art { min-height:0; }
[data-quick] .empty-art { background:transparent; padding:0; }
[data-quick] .empty-art img { max-height:8rem; }
@media(max-width:620px) { .cart-empty-state { grid-template-columns:1fr; } }
</style>
