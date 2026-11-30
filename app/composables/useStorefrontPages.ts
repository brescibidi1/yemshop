import { shopCategories, storefront } from '~/data/storefront'

export function useStorefrontPages() {
  const router = useRouter()

  return (path: string) => router.getRoutes().some(({ path: registered }) =>
    registered === path ||
    (registered === `${storefront.collections}/:categorie?` && path === storefront.collections) ||
    (shopCategories.some(category => category.path === path) &&
      registered.startsWith(`${storefront.collections}/:`) &&
      !registered.slice(storefront.collections.length + 2).includes('/')),
  )
}
