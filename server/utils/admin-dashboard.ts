import { createError, setResponseHeader, type H3Event } from 'h3'
import { privilegedClient, requireAdminSession } from './admin-auth'
import type { Inventory } from '~~/shared/admin-inventory'
import type { WorkspaceDashboard, WorkspaceProduct } from '~~/shared/admin-workspace'
import { publicStoreSettings, readStoreSettings } from './store-settings'
import { resolveInventoryCovers } from './inventory-covers'
import { publiclyEffectivePromotion, readPromotions } from './admin-promotions'

const recentLimit = 4

export async function readWorkspaceDashboard(event: H3Event): Promise<WorkspaceDashboard> {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireAdminSession(event)
  const db = privilegedClient(event)
  const criteria = {
    needle: '', category: null, availability_filter: '', minimum: null, maximum: null,
    ordering: 'newest', requested_page: 1,
  }

  const [catalog, promotions, settings] = await Promise.all([
    db.rpc('admin_inventory', { ...criteria, tab: 'all', promotion_only: false }),
    readPromotions(db),
    readStoreSettings(db).catch(() => undefined),
  ])
  const inventory = catalog.data as Inventory | null
  if (catalog.error || !inventory) {
    throw createError({ statusCode: 503, statusMessage: 'dashboard_unavailable' })
  }

  const recent = await resolveInventoryCovers(db, inventory.products.slice(0, recentLimit))
  const { total, online, hidden, draft, archived } = inventory.counts
  const configuration = settings && publicStoreSettings(settings)
  return {
    counts: { total, online, hidden: Math.max(0, hidden - draft - archived), draft, archived },
    categories: inventory.categories.length,
    onlinePromotions: promotions?.filter(publiclyEffectivePromotion).length ?? null,
    recent: recent.map(product => {
      const state: WorkspaceProduct['state'] = product.online ? 'online'
        : product.publication === 'published' ? 'hidden' : product.publication
      return {
        id: product.id, name: product.name, category: product.category, price: product.price,
        image: product.image, state, promotion: product.promotion, availability: product.availability,
      }
    }),
    configurationState: settings === undefined ? 'unavailable' : settings === null ? 'uninitialized' : 'ready',
    configuration: configuration ? {
      whatsapp: configuration.whatsapp,
      social: Number(Boolean(configuration.instagram)) + Number(Boolean(configuration.snapchat)),
      delivery: { enabled: configuration.delivery.enabled, hasInformation: Boolean(configuration.delivery.information?.trim()) },
      pickup: { enabled: configuration.pickup.enabled, hasInformation: Boolean(configuration.pickup.information?.trim()) },
      ordering: configuration.acceptingOrders,
    } : null,
  }
}
