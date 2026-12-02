<script setup lang="ts">
import type { gsap } from 'gsap'

const route = useRoute()
const { t, localeProperties } = useI18n()
useHead(() => ({ htmlAttrs: { lang: localeProperties.value.language } }))
const { $gsap } = useNuxtApp()
const lightLogo = useRuntimeConfig().public.lightLogoUrl
const activation = computed(() => ['/admin/inscription','/admin/nouveau-mot-de-passe'].includes(route.path))
const editorial = computed(() => activation.value
  ? '/images/auth-editorial-packaging.webp'
  : '/images/auth-editorial-essentials.webp')
const root = useTemplateRef<HTMLElement>('root')
let context: gsap.Context | undefined
onMounted(() => {
  if (!root.value || !$gsap) return
  context = $gsap.context(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    $gsap.from('.access-top', { opacity:.7, duration:.24, clearProps:'opacity' })
    $gsap.from('.access-editorial img', { scale:1.045, duration:.48, ease:'power2.out', clearProps:'transform' })
  }, root.value)
})
onUnmounted(() => context?.revert())
</script>

<template>
  <div ref="root" class="street-objects access" :data-activation="activation || undefined">
    <svg class="access-filters" aria-hidden="true" width="0" height="0">
      <defs>
        <filter id="sneaklab-ink" color-interpolation-filters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 2 0 -.42" result="neutral" />
          <feComposite in="neutral" in2="SourceAlpha" operator="in" result="ink" />
          <feComposite in="ink" in2="SourceGraphic" operator="over" />
        </filter>
      </defs>
    </svg>
    <div class="access-functional">
      <header class="access-top">
        <NuxtLink to="/" class="access-mark" :aria-label="t('navigation.home')" :data-light-logo="!!lightLogo || undefined">
          <img v-if="lightLogo" :src="lightLogo" class="access-mark-light" alt="" width="1086" height="362">
          <img src="/images/sneaklab-logo.webp" class="access-mark-white" alt="" width="1086" height="362">
        </NuxtLink>
        <span>{{ t('admin.brand') }}</span>
      </header>
      <main class="access-main"><slot /></main>
    </div>
    <aside class="access-editorial">
      <Transition name="access-picture">
        <img :key="editorial" :src="editorial" alt="" width="1536" height="1024">
      </Transition>
      <div class="access-statement"><p>{{ t(activation ? 'admin.editorialActivation' : 'admin.editorialLogin') }}</p></div>
    </aside>
  </div>
</template>

<style scoped>
.access { display:grid; grid-template-columns:minmax(0,1.08fr) minmax(0,1fr); min-height:100dvh; --access-form-width:25rem; --access-gutter:clamp(1rem,3vw,2rem); --access-form-padding:clamp(.85rem,2.7dvh,1.6rem); background:var(--street-page); color:var(--street-text); }
.access-filters { position:absolute; pointer-events:none; }
.access-functional { min-width:0; display:grid; grid-template-rows:auto 1fr; }
.access-top { display:flex; align-items:center; gap:.8rem; padding:clamp(.55rem,1.7dvh,1.05rem) max(var(--access-gutter),calc((100% - var(--access-form-width)) / 2)); }
.access-mark { flex:none; }
.access-mark img { display:block; width:clamp(6.15rem,10vw,8.4rem); height:auto; }
.access-mark[data-light-logo] .access-mark-white { display:none; }
.access-mark:not([data-light-logo]) .access-mark-white { filter:url(#sneaklab-ink); }
.access-top > span { text-transform:uppercase; letter-spacing:.065em; padding-inline-start:.8rem; border-inline-start:1px solid var(--street-border); font-size:.75rem; font-weight:700; }
.access-main { align-self:center; width:min(calc(100% - 2 * var(--access-gutter)),var(--access-form-width)); margin-inline:auto; padding-block:var(--access-form-padding); }
.access-editorial { min-width:0; height:100dvh; align-self:start; position:sticky; top:0; isolation:isolate; overflow:hidden; display:flex; align-items:end; background:var(--street-black); color:var(--street-cream); clip-path:polygon(8% 0,100% 0,100% 100%,0 100%); }
.access-editorial::after { content:""; position:absolute; z-index:2; inset:0 0 auto; height:24%; background:var(--street-accent); clip-path:polygon(8% 0,10.4% 0,6.2% 100%); pointer-events:none; }
.access-editorial img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:62% 44%; }
.access[data-activation] .access-editorial img { object-position:38% 47%; }
.access-statement { position:relative; width:100%; padding:clamp(1.25rem,5dvh,3.6rem) clamp(1.75rem,4.6vw,4.6rem); background:linear-gradient(transparent,#0c0c0de8 80%); padding-top:clamp(1.8rem,11dvh,7rem); }
.access-statement p { white-space:pre-line; text-wrap:balance; font:600 clamp(1.3rem,min(3.25vw,7dvh),3.25rem)/1.04 var(--street-font-display); }
.access[data-activation] .access-statement p { font-size:clamp(1.2rem,min(2.65vw,6dvh),2.65rem); }
.access-statement p::before { content:''; display:block; width:2.5rem; height:4px; background:var(--street-accent); transform:skewX(-24deg); margin-bottom:1rem; }
.access-picture-enter-active,.access-picture-leave-active { transition:opacity .28s ease; }
.access-picture-enter-from,.access-picture-leave-to { opacity:0; }
@media (min-width:801px) and (max-height:720px) {
  .access { --access-form-padding:.7rem; }
  .access-statement p::before { margin-bottom:.55rem; }
}
@media(max-width:800px) {
  .access { display:block; }
  .access-functional { min-height:100dvh; display:block; }
  .access-editorial { display:none; }
  .access-top { position:sticky; top:0; z-index:var(--street-layer-sticky); min-height:57px; padding:.45rem max(1rem,env(safe-area-inset-right),env(safe-area-inset-left)); padding-top:calc(.45rem + env(safe-area-inset-top)); background:var(--street-black); color:var(--street-cream); }
  .access-top > span { border-color:#ffffff35; }
  .access-mark:not([data-light-logo]) .access-mark-white { filter:none; }
  .access-mark-light { display:none!important; }
  .access-mark[data-light-logo] .access-mark-white { display:block; }
  .access-main { width:min(calc(100% - 2rem),var(--access-form-width)); padding-block:1.3rem 1.6rem; }
}
@media(prefers-reduced-motion:reduce) { .access-picture-enter-active,.access-picture-leave-active { transition:none; } }
</style>
