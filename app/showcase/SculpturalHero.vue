<script setup lang="ts">
import { heroLayers } from '~/data/sculptural-hero'

definePageMeta({ layout: false })

const { t } = useI18n()
useHead({
  title: () => t('sculpturalHero.preview.title') + ' — YEM/SHOP',
  htmlAttrs: { lang: 'fr-BJ' },
  link: [
    { rel: 'preload', href: '/fonts/bricolage-grotesque-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
    { rel: 'preload', href: '/fonts/onest-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
  ],
})
useSeoMeta({ robots: 'noindex, nofollow' })

const hero = useTemplateRef<{ replay: () => void; animationAvailable: boolean }>('hero')
const previewTop = useTemplateRef<HTMLElement>('previewTop')
const reduced = ref(false)

function replayIntro() {
  previewTop.value?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
  hero.value?.replay()
}
</script>

<template>
  <div ref="previewTop" class="street-objects hero-preview" tabindex="-1">
    <header class="preview-bar">
      <div class="street-container preview-bar-content">
        <NuxtLink to="/__street-objects" class="street-h4">{{ t('brand') }}</NuxtLink>
        <a href="#hero-motion" class="street-label preview-motion-link">{{ t('sculpturalHero.preview.controls') }} <Icon name="ph:arrow-down" class="street-icon street-icon-small" aria-hidden="true" /></a>
      </div>
    </header>
    <main>
      <StreetSculpturalHero ref="hero" standalone :reduced="reduced" :note="t('sculpturalHero.preview.note')" />
      <section id="hero-motion" class="preview-controls" aria-labelledby="hero-motion-heading">
        <div class="street-container preview-controls-grid">
          <div>
            <h2 id="hero-motion-heading" class="street-h3">{{ t('sculpturalHero.preview.controls') }}</h2>
            <p>{{ t('sculpturalHero.preview.hint') }}</p>
            <div class="preview-action-row">
              <StreetButton icon="ph:play" :disabled="!hero?.animationAvailable" @click="replayIntro">{{ t('sculpturalHero.preview.replay') }}</StreetButton>
              <StreetCheckbox v-model="reduced" :label="t('sculpturalHero.preview.reduce')" />
            </div>
            <output class="street-caption street-muted" aria-live="polite">{{ t(hero?.animationAvailable ? 'sculpturalHero.preview.active' : 'sculpturalHero.preview.static') }}</output>
          </div>
          <div>
            <h3 class="street-h4">{{ t('sculpturalHero.preview.assets') }}</h3>
            <ul class="preview-assets">
              <li v-for="{ id, file } in heroLayers" :key="id">
                <span>{{ t('sculpturalHero.preview.layers.' + id) }}</span>
                <span class="street-caption street-muted">{{ file }}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.preview-bar { border-bottom: var(--street-line) solid var(--street-border); }
.preview-bar-content, .preview-action-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--street-space-2) var(--street-space-4);
}
.preview-bar-content { min-height: 3.5rem; justify-content: space-between; }
.preview-motion-link { min-height: var(--street-control-height); display: inline-flex; align-items: center; gap: var(--street-space-1); }
.preview-motion-link:hover { text-decoration: underline; text-underline-offset: .2em; }
.preview-controls { min-height: 53svh; border-top: var(--street-line) solid var(--street-border); background: var(--street-surface); }
.preview-controls-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) minmax(0, .7fr);
  align-items: start;
  gap: clamp(1.5rem, 5vw, 5rem);
  padding-block: var(--street-section-space);
}
.preview-controls p { max-width: 49ch; margin-block: var(--street-space-3) var(--street-space-4); }
.preview-action-row { margin-bottom: var(--street-space-3); }
.preview-assets { margin-top: var(--street-space-2); }
.preview-assets li { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .15rem var(--street-space-2); border-bottom: var(--street-line) solid var(--street-border); padding-block: var(--street-space-2); }
@media (max-width: 680px) {
  .preview-controls-grid { grid-template-columns: 1fr; }
  .preview-bar-content { min-height: 3rem; }
}
</style>
