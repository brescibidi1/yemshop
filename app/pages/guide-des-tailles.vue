<script setup lang="ts">
import { sizeGuideSection } from '~/composables/useShopSizeGuide'
const { t } = useI18n()
const route = useRoute()
const selected = ref(sizeGuideSection(route.query.categorie))
watch(() => route.query.categorie, value => { selected.value = sizeGuideSection(value) })
useSeoMeta({ title: () => t('information.sizing.seoTitle'), description: () => t('assistance.guide.intro') })
</script>

<template>
  <main class="street-container standalone-size-guide">
    <header>
      <p>{{ t('assistance.eyebrow') }}</p>
      <h1 class="street-h1">{{ t('footer.sizing') }}</h1>
      <p>{{ t('assistance.guide.intro') }}</p>
    </header>
    <SizeGuideContent v-model="selected" />
  </main>
</template>

<style scoped>
.standalone-size-guide { max-width:56rem; display:grid; gap:1.25rem; padding-block:clamp(1.35rem,4vw,3rem); }
.standalone-size-guide header { display:grid; gap:.42rem; }
.standalone-size-guide header p { color:var(--street-text-muted); }
.standalone-size-guide header p:first-child { color:var(--street-accent-ink); font-weight:750; font-size:.8rem; }
</style>
