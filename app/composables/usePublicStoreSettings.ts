import type { PublicStoreSettings } from '~~/shared/store-settings'

const key = 'public-store-settings'

export function usePublicStoreSettings() {
  return useFetch<{ settings: PublicStoreSettings | null }>('/api/catalog/settings', { key, dedupe: 'defer', deep: false })
}

export function useStorefrontSettings() {
  const { data } = useNuxtData<{ settings: PublicStoreSettings | null }>(key)
  return computed(() => data.value?.settings ?? null)
}
