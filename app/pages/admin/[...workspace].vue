<script setup lang="ts">
import type { AdminSession } from '~~/shared/admin-validation'

definePageMeta({
  layout:'workspace',
  middleware:'admin',
  validate: route => /^\/admin\/(?:categories|promotions|parametres|compte|produits(?:\/(?:nouveau|[0-9a-f-]{36}(?:\/modifier)?))?)\/?$/i.test(route.path),
})
const { t } = useI18n()
const account = useState<AdminSession['account']>('workspace-account')
const groups = useWorkspaceNavigation()
const { path, title } = useWorkspaceRoute(groups)
const isAccount = computed(() => path.value === '/admin/compte')
useSeoMeta({title,robots:'noindex, nofollow'})
</script>

<template>
  <section class="workspace-transition">
    <h1>{{ title }}</h1>
    <dl v-if="isAccount && account">
      <dt>{{ t('admin.name') }}</dt><dd>{{ account.name || t('workspace.adminRole') }}</dd>
      <dt>{{ t('admin.email') }}</dt><dd>{{ account.email }}</dd>
    </dl>
    <p v-else>{{ t('workspace.inProgress') }}</p>
    <NuxtLink to="/admin" class="workspace-button"><Icon name="ph:arrow-left" aria-hidden="true" />{{ t('workspace.backHome') }}</NuxtLink>
  </section>
</template>
