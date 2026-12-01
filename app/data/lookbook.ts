import { developmentPieces } from './development-catalog'

export interface Piece {
  id: string
  reference: string
  slug: string
  category: 'sneakers' | 'heels' | 'shirts' | 'caps' | 'bags' | 'wallets'
  price: number
  sizes: string[]
  images: string[]
  addedAt?: string
  colors?: string[]
  unavailableSizes?: string[]
  unavailableColors?: string[]
  availability?: 'available' | 'unavailable'
}

// The storefront has no verified catalogue source yet.
export const pieces: Piece[] = import.meta.dev ? developmentPieces : []
