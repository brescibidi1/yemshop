export const storefront = {
  home: '/',
  collections: '/collections',
  archives: '/archives',
  sizing: '/guide-des-tailles',
  shipping: '/livraison-retours',
  contact: '/contact',
  privacy: '/confidentialite',
  products: '/produits',
} as const

export const shopCategories = [
  { id: 'sneakers', label: 'categories.sneakers', path: '/collections/baskets' },
  { id: 'heels', label: 'categories.heels', path: '/collections/escarpins' },
  { id: 'shirts', label: 'categories.shirts', path: '/collections/t-shirts' },
  { id: 'caps', label: 'categories.caps', path: '/collections/casquettes' },
  { id: 'bags', label: 'categories.bags', path: '/collections/sacoches' },
] as const
