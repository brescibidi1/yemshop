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
}

// The storefront has no verified catalogue source yet.
export const pieces: Piece[] = import.meta.dev ? developmentPieces : []
