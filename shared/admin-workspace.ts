export interface WorkspaceProduct {
  id: string
  name: string
  category: string
  price: number
  image: string | null
  state: 'online' | 'hidden' | 'draft' | 'archived'
  promotion: boolean
}

export interface WorkspaceDashboard {
  counts: { total: number; online: number; hidden: number; promotion: number }
  recent: WorkspaceProduct[]
  readiness: { whatsapp: string | null; social: number | null; catalog: boolean }
}
