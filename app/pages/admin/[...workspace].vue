<script setup lang="ts">
import type { AdminSession } from '~~/shared/admin-validation'

definePageMeta({
  layout:'workspace',
  middleware:'admin',
  validate: route => /^\/admin\/(?:categories|promotions|parametres|compte|produits(?:\/(?:nouveau|[0-9a-f-]{36}(?:\/modifier)?))?)\/?$/i.test(route.path),
})
const route = useRoute()
const { t } = useI18n()
const account = useState<AdminSession['account']>('workspace-account')
const groups = useWorkspaceNavigation()
const isAccount = computed(() => route.path === '/admin/compte')
const title = computed(() => route.path === '/admin/produits/nouveau' ? t('workspace.addProduct')
  : groups.value.flatMap(group=>group.items).find(item=>route.path === item.to || route.path.startsWith(item.to+'/'))?.label || t('workspace.home'))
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
