<script setup lang="ts">
import { pieces } from '~/data/lookbook'

const { t } = useI18n()
useSeoMeta({
  title: () => t('seo.title'),
  description: () => t('seo.description'),
  ogTitle: () => t('seo.title'),
  ogDescription: () => t('seo.description'),
  ogType: 'website',
})

const root = useTemplateRef<HTMLElement>('root')
useLookbookMotion(root)
const { add, openCart } = useShopCart()
const whatsappUrl = useShopWhatsApp()
</script>

<template>
  <div ref="root" class="lookbook">
    <main>
      <section class="hero" data-hero aria-labelledby="hero-title">
        <div class="shell hero-plate">
          <figure class="hero-image" data-intro-image>
            <img src="/images/hero.webp" width="1500" height="1000" :alt="t('home.hero.imageAlt')" fetchpriority="high" data-hero-photo>
          </figure>
          <h1 id="hero-title" class="hero-title">
            <span class="reveal-mask"><span data-intro-word>{{ t('home.hero.firstLine') }}</span></span>
            <span class="reveal-mask"><span data-intro-word>{{ t('home.hero.secondLine') }}</span></span>
          </h1>
          <div class="hero-copy" data-intro-copy>
            <p>{{ t('home.hero.description') }}</p>
            <a href="#lookbook" class="hero-link"><Icon name="lucide:chevrons-down" aria-hidden="true" /> {{ t('home.hero.browse') }}</a>
          </div>
        </div>
      </section>

      <section id="lookbook" class="footwear" data-collection-anchor aria-labelledby="footwear-title">
        <div class="shell">
          <div class="editorial-heading">
            <h2 id="footwear-title">{{ t('home.footwear.firstLine') }}<br>{{ t('home.footwear.secondLine') }}</h2>
          </div>
          <div class="footwear-grid">
            <LookbookPiece v-for="(piece, index) in pieces.slice(0, 2)" :id="piece.category === 'heels' ? 'escarpins' : undefined" :key="piece.id" :piece :drift="index === 0 ? -22 : 34" :data-collection-anchor="piece.category === 'heels' ? '' : undefined" @add="add" />
          </div>
        </div>
      </section>

      <section id="vestiaire" class="accessories" data-collection-anchor aria-labelledby="accessories-title">
        <div class="shell">
          <div class="editorial-heading">
            <h2 id="accessories-title">{{ t('home.accessories.firstLine') }}<br>{{ t('home.accessories.secondLine') }}</h2>
            <p>{{ t('home.accessories.description') }}</p>
          </div>
          <div class="accessories-grid">
            <LookbookPiece v-for="(piece, index) in pieces.slice(2)" :key="piece.id" :piece :drift="index === 1 ? 26 : -18" @add="add" />
          </div>
        </div>
      </section>

      <section v-if="whatsappUrl" class="order-strip" aria-labelledby="order-title">
        <div class="shell order-strip-grid">
          <h2 id="order-title">{{ t('home.order.firstLine') }}<br>{{ t('home.order.secondLine') }}</h2>
          <div class="order-strip-copy">
            <p>{{ t('home.order.description') }}</p>
            <button type="button" class="order-strip-button" aria-haspopup="dialog" aria-controls="lookbook-cart" @click="openCart">
              <Icon name="lucide:shopping-bag" aria-hidden="true" />
              {{ t('home.order.openCart') }}
            </button>
          </div>
        </div>
      </section>
    </main>

  </div>
</template>
