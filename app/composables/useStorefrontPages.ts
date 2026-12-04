import { storefront } from '~/data/storefront'
import { categoryHref } from '~~/shared/category'

export function useStorefrontPages() {
  const router = useRouter()
  const { data: categories } = useShopCategories()

  return (path: string) => router.getRoutes().some(({ path: registered }) =>
    registered === path ||
    (registered === `${storefront.collections}/:categorie?` && path === storefront.collections) ||
    (categories.value?.some(category => categoryHref(category) === path) &&
      registered.startsWith(`${storefront.collections}/:`) &&
      !registered.slice(storefront.collections.length + 2).includes('/')),
  )
}
