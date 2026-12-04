import type { InventoryPublication } from './admin-inventory'

export const lookLimits = { products: 12, name: 100, description: 300, order: 9999, page: 12 }

export interface LookProduct {
  id: string
  name: string
  reference: string
  category: string
  image: string | null
  publication: InventoryPublication
  eligibility: 'eligible' | 'unpublished' | 'categoryHidden' | 'unavailable'
  min: number
  max: number
  promotion: boolean
}

export interface PublicLook {
  id: string
  name: string
  description: string
  productIds: string[]
}

export interface AdminLook extends PublicLook {
  order: number
  visible: boolean
  revision: string
  products: LookProduct[]
}

export interface LookInput {
  id: string
  revision: string | null
  name: string
  description: string
  order: number
  visible: boolean
  productIds: string[]
}

export interface LookList {
  rows: AdminLook[]
  total: number
  visible: number
  attention: number
  matches: number
}

export interface LookPicker {
  rows: LookProduct[]
  categories: { id: string; name: string }[]
  more: boolean
}

export function lookState(look: AdminLook) {
  if (!look.visible) return 'hidden'
  const usable = look.products.filter(product => product.eligibility === 'eligible').length
  return usable < 2 ? 'paused' : usable !== look.products.length ? 'partial' : 'online'
}
