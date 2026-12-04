<script setup lang="ts">

const { t, pieceName } = useShopText()
const { data: catalog } = await useShopCatalog()
const sizeRows = computed(() => catalog.value?.products.filter(piece => piece.sizes.length) ?? [])

useSeoMeta({
  title: () => t('information.sizing.seoTitle'),
  description: () => t('information.sizing.intro'),
})
</script>

<template>
  <main class="shop-info">
    <div class="shell shop-info-layout">
      <h1>{{ t('information.sizing.title') }}</h1>
      <div class="shop-info-body">
        <p class="shop-info-intro">{{ t('information.sizing.intro') }}</p>
        <section class="shop-info-section">
          <h2>{{ t('information.sizing.shoesTitle') }}</h2>
          <p>{{ t('information.sizing.shoes') }}</p>
        </section>
        <section class="shop-info-section">
          <h2>{{ t('information.sizing.shirtsTitle') }}</h2>
          <p>{{ t('information.sizing.shirts') }}</p>
        </section>
        <section v-if="sizeRows.length" class="shop-info-section">
          <h2>{{ t('information.sizing.selectionTitle') }}</h2>
          <dl class="shop-info-sizes">
            <div v-for="piece in sizeRows" :key="piece.id">
              <dt>{{ pieceName(piece) }}</dt>
              <dd>{{ piece.sizes.join(', ') }}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  </main>
</template>
