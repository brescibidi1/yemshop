export interface PublicVariant {
  id: string
  label: string
  size?: string
  color?: string
  price: number
  previousPrice?: number
  available: boolean
}

export interface CatalogQuoteLine {
  id: string
  variantId?: string
  quantity: number
}

export interface CatalogQuote {
  total: number
  prices: number[]
  whatsapp?: string
}
