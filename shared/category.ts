export const categoryMediaBucket = 'category-media'
export const categoryMediaVersion = /^[0-9a-f-]{36}-[0-9a-f]{64}$/
export const categoryMediaPath = /^[0-9a-f-]{36}\/[0-9a-f-]{36}-[0-9a-f]{64}\.webp$/
export const categoryNameLimit = 150
export const categoryDescriptionLimit = 1000

export interface PublicCategory {
  id: string
  slug: string
  name: string
  description: string | null
  heroTitle: string | null
  heroDescription: string | null
  image: string | null
  previewKey: string | null
}

export interface AdminCategory extends PublicCategory {
  visible: boolean
  productCount: number
  updatedAt: string
}

export function categoryHref(category: Pick<PublicCategory, 'slug'>) {
  return '/collections/' + category.slug
}

export function categorySearchKey(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr').trim()
}
