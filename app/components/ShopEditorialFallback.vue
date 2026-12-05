<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

defineProps<{ state: 'empty' | 'unavailable' | 'pending' }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
let motion: gsap.Context | undefined

onMounted(() => {
  if (!$gsap || !root.value) return
  motion = $gsap.context(() => {
    const media = $gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      if (!root.value?.querySelector('[data-editorial-art]')) return
      $gsap.timeline({
        scrollTrigger: { trigger: root.value, start: 'top 87%', once: true },
        defaults: { ease: 'power2.out', clearProps: 'opacity,transform' },
      })
        .from('[data-editorial-art]', { scale: 1.04, duration: .68 }, 0)
        .from('[data-editorial-title] > span', { y: 12, opacity: .62, duration: .48, stagger: .055 }, .04)
        .from('[data-editorial-note]', { y: 8, opacity: .68, duration: .4, stagger: .055 }, .19)
    })
    return () => media.revert()
  }, root.value)
})
onUnmounted(() => motion?.revert())
</script>

<template>
  <section ref="root" class="shop-editorial" data-retail-surface="dark" :data-editorial-state="state"
    :aria-labelledby="state !== 'pending' ? 'editorial-style-title' : undefined" :aria-busy="state === 'pending' || undefined">
    <template v-if="state !== 'pending'">
      <div class="shop-editorial-copy">
        <p class="shop-editorial-eyebrow" data-editorial-note>{{ t('storeEditorial.eyebrow') }}</p>
        <h2 id="editorial-style-title" data-editorial-title>
          <span>{{ t('storeEditorial.headline') }}</span>
          <span>{{ t('storeEditorial.accent') }}</span>
        </h2>
        <p class="shop-editorial-description" data-editorial-note>{{ t('storeEditorial.copy') }}</p>
        <NuxtLink :to="storefront.collections" class="street-action" data-size="small" data-editorial-note>
          {{ t('storeEditorial.browse') }} <Icon name="ph:arrow-up-right" aria-hidden="true" />
        </NuxtLink>
      </div>
      <div class="shop-editorial-image">
        <img data-editorial-art src="/images/street-objects/homepage/campaign-complete-look.webp" alt="" width="1600" height="800" loading="lazy" decoding="async">
      </div>
    </template>
    <span v-else class="sr-only">{{ t('catalogStates.loading.title') }}</span>
  </section>
</template>

<style scoped>
.shop-editorial {
  position:relative; isolation:isolate; display:grid; grid-template-columns:minmax(0,42fr) minmax(0,58fr);
  min-height:clamp(20rem,31vw,29rem); color:var(--street-text); background:var(--street-black);
  overflow:hidden; clip-path:polygon(0 0,100% 0,100% calc(100% - 1.25rem),calc(100% - 1.25rem) 100%,0 100%);
}
.shop-editorial-copy {
  position:relative; z-index:1; align-self:center; justify-items:start; display:grid; gap:.78rem;
  padding:clamp(1.5rem,5vw,4.25rem);
}
.shop-editorial-eyebrow {
  display:flex; align-items:center; gap:.6rem; color:var(--street-text); font-size:.76rem; font-weight:750;
}
.shop-editorial-eyebrow::before { content:''; inline-size:1.45rem; block-size:2px; background:var(--street-accent); }
.shop-editorial h2 { font:650 clamp(2.25rem,5.05vw,5rem)/.98 var(--street-font-display); letter-spacing:-.015em; }
.shop-editorial h2 span { display:block; }
.shop-editorial h2 span:last-child { color:var(--street-accent); }
.shop-editorial-description { max-width:34ch; color:var(--street-text-muted); font-size:var(--street-type-small); text-wrap:pretty; }
.shop-editorial .street-action { margin-top:.22rem; }
.shop-editorial .street-action .iconify { transition:translate .16s ease; }
.shop-editorial .street-action:hover .iconify { translate:2px -2px; }
.shop-editorial-image { position:relative; margin-inline-start:clamp(-3rem,-3.2vw,-1.15rem); overflow:hidden; clip-path:polygon(10% 0,100% 0,100% 100%,0 100%); }
.shop-editorial-image img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:73% 44%; }
@media(max-width:760px) {
  .shop-editorial { grid-template-columns:minmax(0,1fr); grid-template-rows:auto auto; }
  .shop-editorial-copy { grid-row:2; padding:1.12rem clamp(1.1rem,5.5vw,1.85rem) 1.4rem; gap:.6rem; }
  .shop-editorial h2 { font-size:clamp(2.25rem,10vw,3.25rem); }
  .shop-editorial-image { grid-row:1; margin:0; aspect-ratio:1.75; clip-path:polygon(0 0,100% 0,100% 90%,0 100%); }
  .shop-editorial-image img { object-position:77% 32%; }
}
@media(prefers-reduced-motion:reduce) { .shop-editorial .street-action:hover .iconify { translate:none; } }
</style>
