export const productMedia = {
  bucket: 'product-media',
  count: 8,
  originalBytes: 25 * 1024 * 1024,
  uploadBytes: 2 * 1024 * 1024,
  pixels: 40_000_000,
  dimension: 1600,
  quality: .85,
  mime: ['image/jpeg', 'image/png', 'image/webp'],
} as const

export interface StudioImage {
  id: string
  asset_path: string
  alt_text: string
  sort_order: number
  is_primary: boolean
}

export interface GalleryOrder {
  id: string
  path: string
}

export interface GalleryResult {
  images: StudioImage[]
  version: string
}

export function studioImageUrl(item: Pick<StudioImage, 'id' | 'asset_path'>, productId?: string) {
  if (/^\/images\/[\w./-]+$/.test(item.asset_path) && !item.asset_path.includes('..')) return item.asset_path
  if (productId && item.id) return '/api/admin/product-media/' + productId + '/' + item.id
  return ''
}
