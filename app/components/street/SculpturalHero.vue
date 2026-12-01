<script setup lang="ts">
import { getHeroAsset, heroLayers, type HeroAssets } from '~/data/sculptural-hero'
import { storefront } from '~/data/storefront'

const props = defineProps<{
  assets?: HeroAssets
  note?: string
  reduced?: boolean
  standalone?: boolean
  compact?: boolean
}>()
const { t } = useI18n()
const root = useTemplateRef<HTMLElement>('root')
const { replay, animationAvailable } = useSculpturalHeroMotion(root, toRef(() => Boolean(props.reduced)))
const titleId = useId()
const layers = computed(() => heroLayers.map(layer => ({
  id: layer.id,
  asset: props.assets?.[layer.id] ?? getHeroAsset(layer),
})))
defineExpose({ replay, animationAvailable })
</script>

<template>
  <section ref="root" class="sculptural-hero" :class="{ 'sculptural-compact': compact }" :aria-labelledby="titleId">
    <div class="street-container sculptural-grid">
      <div class="sculptural-editorial">
        <p class="hero-kicker street-label" data-sculptural-kicker>
          <span aria-hidden="true" />{{ t('sculpturalHero.eyebrow') }}
        </p>
        <h1 :id="titleId" class="sculptural-title">
          <span data-sculptural-title>{{ t('sculpturalHero.titleStart') }}</span>
          <span class="sculptural-title-tail">
            <span data-sculptural-title><em>{{ t('sculpturalHero.titleAccent') }}</em> {{ t('sculpturalHero.titleMiddle') }}</span>
            <span data-sculptural-title>{{ t('sculpturalHero.titleEnd') }}</span>
          </span>
        </h1>
        <p class="sculptural-description street-body-large" data-sculptural-copy>{{ t('sculpturalHero.description') }}</p>
        <div class="sculptural-actions" data-sculptural-actions>
          <NuxtLink :to="storefront.collections" class="street-action sculptural-primary" :data-variant="compact ? 'primary' : 'accent'">
            {{ t('sculpturalHero.primary') }} <Icon name="ph:arrow-up-right" class="street-icon street-icon-small" aria-hidden="true" />
          </NuxtLink>
          <StreetTextLink :to="compact ? '#home-categories' : storefront.collections + '#categories'" :external="standalone" variant="quiet" class="sculptural-secondary">
            {{ t('sculpturalHero.secondary') }} <Icon name="ph:arrow-right" class="street-icon street-icon-small" aria-hidden="true" />
          </StreetTextLink>
        </div>
      </div>

      <figure class="sculptural-figure">
        <div class="sculptural-stage">
          <span class="stage-shadow" aria-hidden="true" />
          <div
            v-for="{ id, asset } in layers"
            :key="id"
            class="stage-layer"
            :data-sculptural-layer="id"
            :style="{ '--layer-ratio': asset.width + ' / ' + asset.height, '--layer-native-width': asset.width + 'px' }"
            :aria-hidden="id === 'sneaker' ? undefined : true"
          >
            <div class="stage-fill" data-sculptural-offset>
              <div class="stage-fill" :data-sculptural-entry="id === 'sneaker' ? 'product' : 'volume'">
                <div class="stage-fill" :data-sculptural-idle="id === 'sneaker' ? '' : undefined">
                  <img
                    class="layer-image"
                    :src="asset.src"
                    :srcset="asset.srcset"
                    :sizes="asset.sizes"
                    :width="asset.width"
                    :height="asset.height"
                    :alt="id === 'sneaker' ? asset.alt ?? t('sculpturalHero.sneakerAlt') : ''"
                    :loading="id === 'sneaker' ? 'eager' : undefined"
                    :fetchpriority="id === 'sneaker' ? 'high' : id === 'arch' || id === 'platform' ? 'auto' : 'low'"
                    decoding="async"
                  >
                  <span v-if="id === 'platform'" class="stage-cast-shadow" data-sculptural-shadow />
                </div>
              </div>
            </div>
          </div>
        </div>
        <figcaption v-if="note" class="sculptural-note street-caption">{{ note }}</figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.sculptural-hero {
  overflow: clip;
  background: var(--street-page);
  color: var(--street-text);
}
.sculptural-grid {
  display: grid;
  grid-template-columns: minmax(0, .76fr) minmax(0, 1.24fr);
  align-items: center;
  min-height: clamp(34rem, 45vw, 49rem);
  padding-block: clamp(2rem, 3.7vw, 4.5rem);
}
.sculptural-editorial {
  position: relative;
  z-index: var(--street-layer-raised);
  display: grid;
  justify-items: start;
  gap: clamp(.85rem, 1.4vw, 1.35rem);
  padding-block: var(--street-space-5);
}
.hero-kicker {
  display: flex;
  align-items: center;
  gap: var(--street-space-2);
  letter-spacing: .021em;
}
.hero-kicker > span { width: 1.35rem; height: 2px; background: var(--street-accent); }
.sculptural-title {
  font-family: var(--street-font-display);
  font-size: clamp(3.45rem, 6.15vw, 6.4rem);
  font-weight: 685;
  line-height: .94;
  letter-spacing: normal;
}
.sculptural-title span { display: block; }
.sculptural-title-tail > span:first-child { white-space:nowrap; }
.sculptural-title em { color: var(--street-accent-ink); font-style: normal; }
.sculptural-description { max-width: 24rem; }
.sculptural-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--street-space-2) var(--street-space-4);
  align-items: center;
  margin-top: var(--street-space-1);
}
.sculptural-hero .sculptural-primary:hover { box-shadow: inset 0 0 0 2px var(--street-text); }
.sculptural-secondary { display: inline-flex; align-items: center; gap: var(--street-space-2); min-height: var(--street-control-height); }
.sculptural-figure { position: relative; min-width: 0; margin: 0 0 0 -6%; }
.sculptural-stage { position: relative; isolation: isolate; aspect-ratio: 1.34; }
.stage-shadow {
  position: absolute;
  inset: 83% 0 0 9%;
  pointer-events: none;
  background: radial-gradient(ellipse at 51% 48%, color-mix(in srgb, var(--street-black) 18%, transparent), transparent 70%);
}
.stage-layer {
  position: absolute;
  inset: var(--layer-y) auto auto var(--layer-x);
  width: var(--layer-w);
  max-width: var(--layer-native-width);
  aspect-ratio: var(--layer-ratio);
}
.stage-fill { position: absolute; inset: 0; }
.layer-image { position: relative; display: block; width: 100%; height: 100%; object-fit: contain; }
.stage-layer[data-sculptural-layer="arch"] { --layer-x: 30%; --layer-y: 1%; --layer-w: 52%; }
.stage-layer[data-sculptural-layer="sculpture"] { --layer-x: 76.5%; --layer-y: 30%; --layer-w: 18%; }
.stage-layer[data-sculptural-layer="platform"] { --layer-x: 20.5%; --layer-y: 66.5%; --layer-w: 62%; }
.stage-layer[data-sculptural-layer="sneaker"] { --layer-x: 19%; --layer-y: 6%; --layer-w: 61%; }
.stage-layer[data-sculptural-layer="ring"] { --layer-x: 8%; --layer-y: 76%; --layer-w: 19%; }
.stage-layer[data-sculptural-layer="sphere"] { --layer-x: 83%; --layer-y: 80%; --layer-w: 11%; }
[data-sculptural-layer="sphere"] [data-sculptural-entry]::before,
[data-sculptural-layer="sculpture"] [data-sculptural-entry]::before {
  content: "";
  position: absolute;
  inset: 92% -13% -7% 7%;
  pointer-events: none;
  background: radial-gradient(ellipse, color-mix(in srgb, var(--street-black) 22%, transparent), transparent 71%);
}
[data-sculptural-layer="arch"] [data-sculptural-entry]::before {
  content: "";
  position: absolute;
  inset: 94% -6% -7% -5%;
  pointer-events: none;
  background: radial-gradient(ellipse, color-mix(in srgb, var(--street-black) 15%, transparent), transparent 72%);
}
.stage-cast-shadow {
  position: absolute;
  inset: 5% 13% 73% 15%;
  border-radius: 50%;
  pointer-events: none;
  background: radial-gradient(ellipse, color-mix(in srgb, var(--street-black) 46%, transparent), color-mix(in srgb, var(--street-black) 15%, transparent) 51%, transparent 72%);
  opacity: .64;
  transform-origin: center;
}
.sculptural-note {
  margin: clamp(.85rem, 1.6vw, 1.5rem) auto 0;
  max-width: 32rem;
  text-align: center;
  color: var(--street-text-muted);
}

@media (max-width: 879px) {
  .sculptural-grid { grid-template-columns: 1fr; min-height: 0; gap: var(--street-space-1); padding-block: clamp(1.5rem, 5vw, 3rem); }
  .sculptural-editorial { padding-block: 0; gap: var(--street-space-3); }
  .sculptural-title { font-size: clamp(2.85rem, 8.6vw, 4.9rem); }
  .sculptural-description { max-width: 29rem; }
  .sculptural-actions { column-gap: var(--street-space-3); }
  .sculptural-figure { margin: 0; width: min(100%, 38rem); justify-self: center; }
  .sculptural-stage { aspect-ratio: 1.23; }
  .stage-layer[data-sculptural-layer="arch"] { --layer-x: 30%; --layer-y: 2%; --layer-w: 56%; }
  .stage-layer[data-sculptural-layer="sculpture"] { --layer-x: 81%; --layer-y: 33%; --layer-w: 16%; }
  .stage-layer[data-sculptural-layer="sneaker"] { --layer-x: 11%; --layer-y: 9%; --layer-w: 72%; }
  .stage-layer[data-sculptural-layer="platform"] { --layer-x: 16%; --layer-y: 69%; --layer-w: 69%; }
  .stage-layer[data-sculptural-layer="sphere"] { --layer-x: 84%; --layer-y: 81%; --layer-w: 11%; }
  .stage-layer[data-sculptural-layer="ring"] { --layer-x: 5%; --layer-y: 77%; --layer-w: 19%; }
}
@media (375px <= width <= 879px) {
  .sculptural-title .sculptural-title-tail { display: flex; flex-wrap: wrap; column-gap: .17em; }
}
@media (375px <= width <= 409px) {
  .sculptural-title { font-size: 2.65rem; }
}
@media (max-width: 520px) {
  .sculptural-stage { aspect-ratio: 1.06; }
  .stage-layer[data-sculptural-layer="arch"] { --layer-x: 36%; --layer-y: 3%; --layer-w: 57%; }
  .stage-layer[data-sculptural-layer="sculpture"] { display: none; }
  .stage-layer[data-sculptural-layer="sneaker"] { --layer-x: 7%; --layer-y: 6%; --layer-w: 81%; }
  .stage-layer[data-sculptural-layer="platform"] { --layer-x: 14%; --layer-y: 68%; --layer-w: 75%; }
  .stage-layer[data-sculptural-layer="ring"] { --layer-x: 3%; --layer-y: 81%; --layer-w: 19%; }
  .stage-layer[data-sculptural-layer="sphere"] { --layer-x: 83%; --layer-y: 77%; --layer-w: 13%; }
}
@media (max-width: 374px) {
  .sculptural-note { min-height: 2lh; }
}
</style>
