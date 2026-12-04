export function useWorkspaceNavigation() {
  const { t } = useI18n()
  return computed(() => [
    { label:t('workspace.groups.work'), items:[{to:'/admin',label:t('workspace.home')}] },
    { label:t('workspace.groups.catalog'), items:[
      {to:'/admin/produits',label:t('workspace.products')},
      {to:'/admin/categories',label:t('workspace.categories')},
      {to:'/admin/promotions',label:t('workspace.promotions')},
      {to:'/admin/looks',label:t('looks.title')},
    ] },
    { label:t('workspace.groups.store'), items:[{to:'/admin/parametres',label:t('workspace.short.settings')}] },
    { label:t('workspace.groups.account'), items:[{to:'/admin/compte',label:t('workspace.account')}] },
  ])
}

export function useWorkspaceRoute(groups: ReturnType<typeof useWorkspaceNavigation>) {
  const route = useRoute()
  const { t } = useI18n()
  const path = computed(() => route.path.toLowerCase().replace(/\/+$/, ''))
  const active = (destination: string) => path.value === destination
    || (destination !== '/admin' && path.value.startsWith(destination + '/'))
  const title = computed(() => path.value === '/admin/produits/nouveau'
    ? t('workspace.addProduct')
    : groups.value.flatMap(group => group.items).find(item => active(item.to))?.label ?? t('workspace.home'))
  return { path, active, title }
}
