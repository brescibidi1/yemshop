export const storefront = {
  home: '/',
  cart: '/panier',
  checkout: '/commande',
  collections: '/collections',
  archives: '/archives',
  sizing: '/guide-des-tailles',
  shipping: '/livraison-retours',
  contact: '/contact',
  faq: '/faq',
  terms: '/conditions-de-vente',
  cookies: '/cookies',
  legal: '/mentions-legales',
  privacy: '/confidentialite',
  products: '/produits',
} as const

export const shopCategories = [
  { id: 'sneakers', label: 'categories.sneakers', path: '/collections/baskets', image: '/images/TRK-01.webp' },
  { id: 'heels', label: 'categories.heels', path: '/collections/escarpins', image: '/images/ANG-02.webp' },
  { id: 'shirts', label: 'categories.shirts', path: '/collections/t-shirts', image: '/images/BLK-03.webp' },
  { id: 'caps', label: 'categories.caps', path: '/collections/casquettes', image: '/images/VIS-04.webp' },
  { id: 'bags', label: 'categories.bags', path: '/collections/sacoches', image: '/images/UTL-05.webp' },
  { id: 'wallets', label: 'categories.wallets', path: '/collections/portefeuilles', image: undefined },
] as const
