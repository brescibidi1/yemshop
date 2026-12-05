<script setup lang="ts">
definePageMeta({
  layout:'workspace',
  middleware:'admin',
  validate: route => /^\/admin\/(?:categories|promotions|parametres|produits(?:\/(?:nouveau|[0-9a-f-]{36}(?:\/modifier)?))?)\/?$/i.test(route.path),
})
const { t } = useI18n()
const groups = useWorkspaceNavigation()
const { title } = useWorkspaceRoute(groups)
useSeoMeta({title,robots:'noindex, nofollow'})
</script>

<template>
  <section class="workspace-transition">
    <h1>{{ title }}</h1>
    <p>{{ t('workspace.inProgress') }}</p>
    <NuxtLink to="/admin" class="workspace-button"><Icon name="ph:arrow-left" aria-hidden="true" />{{ t('workspace.backHome') }}</NuxtLink>
  </section>
</template>
