<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

withDefaults(defineProps<{
  name: string
  amount: number
  image: string
  imageAlt: string
  to: RouteLocationRaw
  action: string
  category?: string
  badge?: string
  external?: boolean
  variant?: 'standard' | 'compact' | 'featured' | 'editorial'
  imagePosition?: string
}>(), { variant: 'standard', imagePosition: 'center' })
</script>

<template>
  <article class="product-card" :data-variant="variant">
    <div class="product-media">
      <img :src="image" :alt="imageAlt" :style="{ objectPosition: imagePosition }" width="512" height="512" loading="lazy">
      <StreetProductBadge v-if="badge" tone="accent" class="product-mark">{{ badge }}</StreetProductBadge>
    </div>
    <div class="product-copy">
      <div class="product-caption">
        <div>
          <p v-if="category" class="street-caption street-muted">{{ category }}</p>
          <h3 class="street-h4">{{ name }}</h3>
        </div>
        <StreetPriceDisplay :amount="amount" />
      </div>
      <slot name="availability" />
      <StreetTextLink :to="to" :external="external" :aria-label="action + ' — ' + name" class="product-action">
        {{ action }} <Icon name="ph:arrow-up-right" class="street-icon street-icon-small" aria-hidden="true" />
      </StreetTextLink>
    </div>
  </article>
</template>

<style scoped>
.product-card { min-width: 0; display: grid; align-content: start; gap: var(--street-space-3); }
.product-media { position: relative; overflow: hidden; border-radius: var(--street-radius-media); background: var(--street-surface-subtle); }
.product-media img { width: 100%; height: auto; aspect-ratio: 1.13; object-fit: cover; }
.product-mark { position: absolute; inset: var(--street-space-3) auto auto var(--street-space-3); max-inline-size: calc(100% - var(--street-space-5)); }
.product-caption { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: var(--street-space-1) var(--street-space-3); }
.product-caption h3 { overflow-wrap: anywhere; }
.product-copy { display: grid; align-content: start; gap: var(--street-space-2); min-width: 0; }
.product-card .product-action { display: inline-flex; justify-self: start; gap: var(--street-space-2); align-items: center; min-height: var(--street-control-height); }
.product-card .product-action:hover { text-decoration-thickness: .13em; }
.product-card[data-variant="compact"] {
  grid-template-columns: minmax(5rem, 28%) minmax(0, 1fr);
  gap: var(--street-space-4);
  align-items: center;
  padding: var(--street-space-3);
  border-block: var(--street-line) solid var(--street-border);
}
[data-variant="compact"] img { aspect-ratio: 1; }
[data-variant="compact"] .product-mark { position: static; margin: var(--street-space-1); }
[data-variant="featured"] {
  gap: 0;
  overflow: hidden;
  border-radius: var(--street-radius-media);
  background: var(--street-surface);
}
[data-variant="featured"] .product-media { border-radius: 0; }
[data-variant="featured"] .product-media img { aspect-ratio: 1.65; }
[data-variant="featured"] .product-copy { padding: clamp(1rem, 2vw, 2rem); }
[data-variant="featured"] h3, [data-variant="editorial"] h3 { font-size: var(--street-type-h3); }
[data-variant="featured"] .product-action {
  padding-inline: var(--street-space-3);
  border-radius: var(--street-radius);
  background: var(--street-action);
  color: var(--street-on-action);
  text-decoration: none;
}
[data-variant="featured"] .product-action:hover { background: var(--street-action-hover); }
[data-variant="editorial"] {
  grid-template-columns: minmax(0, 1.65fr) minmax(0, 1fr);
  align-items: end;
  gap: clamp(1rem, 3vw, 2.5rem);
  padding: clamp(.75rem, 2vw, 2rem);
  background: var(--street-surface-subtle);
}
[data-variant="editorial"] .product-caption, [data-variant="compact"] .product-caption { display: grid; }
[data-variant="editorial"] .product-action { color: var(--street-text); }
[data-variant="editorial"] .street-muted { color: var(--street-text); }
[data-variant="editorial"] .product-media img { aspect-ratio: 1.18; }
@media (max-width: 520px) {
  .product-card[data-variant="editorial"] { grid-template-columns: 1fr; }
}
</style>
