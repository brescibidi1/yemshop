import type { PublicVariant } from '~~/shared/public-catalog'
import { developmentPieces } from './development-catalog'

export interface ProductDetails {
  description?: string[]
  specifications?: { label: string; value: string }[]
  highlights?: string[]
  care?: string[]
  delivery?: string[]
}

export type ProductImagePresentation = 'photo' | 'cutout' | 'detail'

export interface Piece {
  id: string
  reference: string
  slug: string
  category: 'sneakers' | 'heels' | 'shirts' | 'caps' | 'bags' | 'wallets' | 'other'
  categoryId?: string
  name?: string
  description?: string
  imageAlt?: string
  variants?: PublicVariant[]
  fromPrice?: boolean
  hasOffer?: boolean
  price: number
  previousPrice?: number
  isNew?: boolean
  limitedAvailability?: boolean
  sizes: string[]
  images: string[]
  imagePresentation?: Record<string, ProductImagePresentation>
  addedAt?: string
  colors?: string[]
  displayColor?: string
  details?: ProductDetails
  unavailableSizes?: string[]
  unavailableColors?: string[]
  availability?: 'available' | 'unavailable'
}

export const pieces: Piece[] = developmentPieces
