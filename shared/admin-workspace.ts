import type { InventoryProduct } from './admin-inventory'

export interface WorkspaceProduct extends Pick<InventoryProduct, 'id' | 'name' | 'category' | 'price' | 'image' | 'promotion' | 'availability'> {
  state: 'online' | 'hidden' | 'draft' | 'archived'
}

interface StoreOption {
  enabled: boolean
  hasInformation: boolean
}

export interface WorkspaceDashboard {
  counts: { total: number; online: number; hidden: number; draft: number; archived: number }
  categories: number
  onlinePromotions: number | null
  recent: WorkspaceProduct[]
  configurationState?: 'unavailable' | 'uninitialized' | 'ready'
  configuration: {
    whatsapp: string | null
    social: number
    delivery: StoreOption
    pickup: StoreOption
    ordering: boolean
  } | null
}
