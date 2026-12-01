const heroImagePath = '/images/street-objects/hero/optimized'

export const heroLayers = [
  { id: 'arch', file: 'hero-arch.webp', width: 492, height: 482, depth: .17, scroll: -8 },
  { id: 'sculpture', file: 'hero-sculpture.webp', width: 291, height: 491, depth: .28, scroll: -13 },
  { id: 'platform', file: 'hero-platform.webp', width: 600, height: 252, depth: .26, scroll: 5 },
  { id: 'sneaker', file: 'hero-sneaker.webp', width: 1207, height: 915, depth: .68, scroll: -22 },
  { id: 'ring', file: 'hero-ring.webp', width: 415, height: 341, depth: .9, scroll: 14 },
  { id: 'sphere', file: 'hero-sphere.webp', width: 296, height: 302, depth: 1, scroll: 19 },
] as const

export type HeroLayerId = typeof heroLayers[number]['id']
export interface HeroAsset {
  src: string
  width: number
  height: number
  alt?: string
  srcset?: string
  sizes?: string
}

export type HeroAssets = Partial<Record<HeroLayerId, HeroAsset>>

export function getHeroAsset(layer: typeof heroLayers[number]): HeroAsset {
  const src = `${heroImagePath}/${layer.file}`
  const asset = { src, width: layer.width, height: layer.height }
  if (layer.id !== 'sneaker') return asset

  return {
    ...asset,
    srcset: `${heroImagePath}/hero-sneaker-720.webp 720w, ${src} ${layer.width}w`,
    sizes: '(max-width: 479px) 80vw, (max-width: 879px) 470px, (max-width: 1399px) 38vw, 520px',
  }
}
