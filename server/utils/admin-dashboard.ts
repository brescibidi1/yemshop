import { createError, setResponseHeader, type H3Event } from 'h3'
import { privilegedClient, requireAdminSession } from './admin-auth'
import type { Inventory } from '~~/shared/admin-inventory'
import type { WorkspaceDashboard, WorkspaceProduct } from '~~/shared/admin-workspace'
import { studioImageUrl } from '~~/shared/product-media'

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
    db.rpc('admin_inventory', { ...criteria, tab: 'online', promotion_only: true }),
    db.from('store_settings')
      .select('whatsapp_number,instagram_username,snapchat_username,delivery_enabled,delivery_information,pickup_enabled,pickup_information,ordering_enabled')
      .eq('singleton', true).maybeSingle(),
  ])
  const inventory = catalog.data as Inventory | null
  if (catalog.error || !inventory) {
    throw createError({ statusCode: 503, statusMessage: 'dashboard_unavailable' })
  }

  const recent = inventory.products.slice(0, recentLimit)
  const storedCovers = recent.filter(product => product.image && !studioImageUrl({ id: '', asset_path: product.image }))
  const { data: covers } = storedCovers.length
    ? await db.from('product_images').select('id,product_id,asset_path')
      .in('product_id', storedCovers.map(product => product.id))
      .in('asset_path', storedCovers.map(product => product.image!))
    : { data: [] }
  const { total, online, hidden, draft, archived } = inventory.counts
  const configuration = settings.data
  return {
    counts: { total, online, hidden: Math.max(0, hidden - draft - archived), draft, archived },
    categories: inventory.categories.length,
    onlinePromotions: promotions.error ? null : (promotions.data as Inventory | null)?.matches ?? null,
    recent: recent.map(product => {
      const cover = covers?.find(item => item.product_id === product.id && item.asset_path === product.image)
      const image = cover ? studioImageUrl(cover, product.id)
        : product.image ? studioImageUrl({ id: '', asset_path: product.image }) : ''
      const state: WorkspaceProduct['state'] = product.online ? 'online'
        : product.publication === 'published' ? 'hidden' : product.publication
      return {
        id: product.id, name: product.name, category: product.category, price: product.price,
        image: image || null, state, promotion: product.promotion, availability: product.availability,
      }
    }),
    configuration: !settings.error && configuration ? {
      whatsapp: configuration.whatsapp_number,
      social: Number(/^[a-zA-Z0-9_](?:[a-zA-Z0-9_.]{0,28}[a-zA-Z0-9_])?$/.test(configuration.instagram_username ?? ''))
        + Number(/^[a-zA-Z][a-zA-Z0-9._-]{2,14}$/.test(configuration.snapchat_username ?? '')),
      delivery: { enabled: configuration.delivery_enabled, hasInformation: !!configuration.delivery_information?.trim() },
      pickup: { enabled: configuration.pickup_enabled, hasInformation: !!configuration.pickup_information?.trim() },
      ordering: configuration.ordering_enabled,
    } : null,
  }
}
