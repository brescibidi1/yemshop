import type { Availability } from './product-configuration'
import type { InventoryPublication } from './admin-inventory'

export const promotionPageSize = 12
export const maximumXof = 2147483647
export const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/

export function validXof(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= maximumXof
}

export function validPromotion(regular: number, price: unknown): price is number {
  return validXof(regular) && validXof(price) && price < regular
}

export function promotionBasisPoints(value: string) {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(value.trim())
  if (!match) return null
  const points = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return points > 0 && points <= 10000 ? points : null
}

export function promotionPrice(regular: number, basisPoints: number) {
  if (!validXof(regular) || !Number.isInteger(basisPoints) || basisPoints < 1 || basisPoints > 10000) return null
  const price = Math.floor((regular * (10000 - basisPoints) + 5000) / 10000)
  return validPromotion(regular, price) ? price : null
}

export function promotionPercent(regular: number, price: number) {
  return validPromotion(regular, price) ? (regular - price) * 100 / regular : 0
}

export interface PromotionTarget {
  variant: string | null
  label: string | null
  regular: number
  price: number | null
  usable: boolean
  affected: number
}

export interface PromotionProduct {
  id: string
  slug: string
  name: string
  reference: string
  category: { id: string; name: string; visible: boolean }
  image: string | null
  publication: InventoryPublication
  availability: Availability
  version: string
  target: PromotionTarget
  variantTargets: PromotionTarget[]
  offers: PromotionTarget[]
  varied: boolean
  publicEligible: boolean
}

export interface PromotionResults {
  rows: PromotionProduct[]
  categories: { id: string; name: string }[]
  page: number
  more: boolean
  stats: { products: number; average: number | null; visible: number }
}

export interface PromotionMutation {
  id: string
  version: string
  variant: string | null
  price: number | null
  replace: boolean
}

export interface PromotionOutcome {
  id: string
  variant: string | null
  outcome: 'saved' | 'conflict' | 'invalid' | 'replacement' | 'unavailable' | 'failed'
}
