<script setup lang="ts">
import { storefront } from '~/data/storefront'

const { t } = useI18n()
const open = useCookiePreferences()
const route = useRoute()
watch(() => route.fullPath, () => { open.value = false })
</script>

<template>
  <StreetDialog id="shop-cookie-preferences" v-model="open" class="cookie-preferences"
    :title="t('modern.cookiePreferences')" :description="t('editorialLegal.preferences.intro')">
    <dl class="cookie-uses">
      <div>
        <dt>{{ t('editorialLegal.preferences.cart') }}</dt>
        <dd>{{ t('editorialLegal.preferences.cartCopy') }}</dd>
      </div>
      <div>
        <dt>{{ t('editorialLegal.preferences.optional') }}</dt>
        <dd>{{ t('editorialLegal.preferences.optionalCopy') }}</dd>
      </div>
    </dl>
    <template #actions>
      <NuxtLink :to="storefront.cookies" class="street-action" data-variant="outline" @click="open = false">
        {{ t('editorialLegal.preferences.details') }} <Icon name="ph:arrow-right" aria-hidden="true" />
      </NuxtLink>
    </template>
  </StreetDialog>
</template>

<style scoped>
.cookie-preferences:deep(.overlay-panel) { width:min(100%,30rem); gap:.85rem; box-sizing:border-box; }
.cookie-preferences:deep(.overlay-heading h2) { font:600 clamp(1.5rem,3.8vw,1.9rem)/1.08 var(--street-font-display); }
.cookie-preferences:deep(.overlay-content > p) { color:var(--street-text-muted); font-size:.88rem; }
.cookie-preferences:deep(.overlay-actions) { justify-content:flex-end; }
.cookie-preferences .street-action { min-height:44px; }
.cookie-uses > div { padding:.66rem 0; border-top:1px solid var(--street-border); }
.cookie-uses dt { color:var(--street-text); font-weight:750; font-size:.87rem; }
.cookie-uses dd { margin-top:.2rem; color:var(--street-text-muted); font-size:.85rem; }
@media (max-width:600px) {
  .cookie-preferences[open] { place-items:end center; padding:0; }
  .cookie-preferences:deep(.overlay-panel) {
    width:100%; max-height:calc(100dvh - 2rem); min-height:0;
    padding:1rem var(--street-gutter) max(1rem,env(safe-area-inset-bottom)); border-radius:1rem 1rem 0 0;
  }
}
</style>
