<script setup lang="ts">
const { t } = useI18n()
const { open, context } = useShopSizeGuide()
const selected = ref(context.value.section)
const visited = ref(open.value)
const route = useRoute()
watch(() => route.path, () => { open.value = false })
watch(open, visible => {
  if (!visible) return
  selected.value = context.value.section
  visited.value = true
})
</script>

<template>
  <StreetDialog id="shop-size-guide" v-model="open" class="shop-size-guide" :title="t('footer.sizing')" :description="t('assistance.guide.intro')">
    <SizeGuideContent v-if="visited" v-model="selected" :product="context.product" />
  </StreetDialog>
</template>

<style scoped>
.shop-size-guide:deep(.overlay-panel) { width:min(100%,54rem); padding:clamp(.95rem,2.5vw,1.55rem); gap:.4rem; color:var(--street-text); }
.shop-size-guide:deep(.overlay-heading h2) { font:600 clamp(1.75rem,3.8vw,2.5rem)/1.1 var(--street-font-display); }
.shop-size-guide:deep(.overlay-content) { padding:2px 4px 4px; margin-inline:-4px; }
.shop-size-guide:deep(.overlay-content > p) { color:var(--street-text-muted); font-size:.88rem; }
@media(max-width:650px) {
  .shop-size-guide { padding:0; }
  .shop-size-guide:deep(.overlay-panel) {
    height:100%; border-radius:0;
    padding:max(.6rem,env(safe-area-inset-top)) max(.9rem,env(safe-area-inset-right)) max(.7rem,env(safe-area-inset-bottom)) max(.9rem,env(safe-area-inset-left));
  }
}
</style>
