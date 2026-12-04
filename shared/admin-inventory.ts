export const inventoryTabs = ['all','online','hidden','draft','archived'] as const
export const inventorySorts = ['newest','updated','name','price-asc','price-desc'] as const
export const inventoryAvailability = ['available','unavailable','confirmation','untracked'] as const
export const inventoryActions = ['publish','hide','archive','restore'] as const
export const inventoryPageSize = 12
export const inventoryId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export type InventoryAction = typeof inventoryActions[number]
export type InventoryPublication = 'draft' | 'published' | 'archived'
export interface InventoryProduct {
  id:string; name:string; reference:string; category:string; regular:number; price:number
  publication:InventoryPublication; online:boolean; promotion:boolean; image:string|null
  availability:typeof inventoryAvailability[number]; variants:number
}
export interface Inventory {
  counts:Record<'total'|'online'|'hidden'|'draft'|'archived'|'promotion',number>
  products:InventoryProduct[]
  categories:{ id:string; name:string }[]
  matches:number
  page:number
}

export function inventoryCan(action:InventoryAction, product:Pick<InventoryProduct, 'publication'>) {
  return action==='publish' ? product.publication==='draft' : action==='hide' ? product.publication==='published'
    : action==='restore' ? product.publication==='archived' : product.publication!=='archived'
}
