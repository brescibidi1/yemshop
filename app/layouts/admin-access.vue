<script setup lang="ts">
const { t, localeProperties } = useI18n()

useHead(() => ({
  htmlAttrs: { lang: localeProperties.value.language },
  meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content' }],
}))
</script>

<template>
  <div class="street-objects access-auth">
    <header class="access-auth-branding">
      <img class="access-auth-photo" src="/images/hero.webp" alt="" width="1536" height="1024" fetchpriority="high">
      <div class="access-auth-brand">
        <img src="/images/sneaklab-logo.webp" alt="SneakLab" width="1086" height="362">
        <span>{{ t('workspace.brandDesignation') }}</span>
      </div>
      <NuxtLink to="/" class="access-auth-store" :aria-label="t('admin.navigation.store')">{{ t('admin.loginStore') }}</NuxtLink>
    </header>
    <main class="access-auth-main">
      <slot />
    </main>
  </div>
</template>

<style src="~/assets/css/admin-access.css"></style>
