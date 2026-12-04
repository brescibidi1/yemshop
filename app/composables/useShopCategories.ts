import type { PublicCategory } from '~~/shared/category'

export function useShopCategories() {
  return useFetch<PublicCategory[]>('/api/catalog/categories', { key: 'public-categories', deep: false, dedupe: 'defer' })
}
