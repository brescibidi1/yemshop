import { createError, setResponseHeader, type H3Event } from 'h3'
import { privilegedClient, requireAdminSession } from './admin-auth'
import type { WorkspaceDashboard, WorkspaceProduct } from '~~/shared/admin-workspace'

interface RecentRow {
  id: string
  name: string
  publication: 'draft' | 'published' | 'archived'
  effective_price_xof: number
  promotional_price_xof: number | null
  categories: { name: string; is_visible: boolean }
  product_images: { asset_path: string }[]
  product_variants: { id: string }[]
}

export async function readWorkspaceDashboard(event: H3Event): Promise<WorkspaceDashboard> {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  await requireAdminSession(event)
  const db = privilegedClient(event)
  const [total, online, promos, variantPromos, recent, settings] = await Promise.all([
    db.from('products').select('id', { count:'exact', head:true }),
    db.from('products').select('id,categories!inner(is_visible)', { count:'exact', head:true })
      .eq('publication','published').eq('categories.is_visible',true),
    db.from('products').select('id', { count:'exact', head:true })
      .neq('publication','archived').not('promotional_price_xof','is',null),
    db.from('products').select('id,product_variants!product_variants_product_id_fkey!inner(id)', { count:'exact', head:true })
      .neq('publication','archived').is('promotional_price_xof',null)
      .eq('product_variants.is_active',true).not('product_variants.promotional_price_xof','is',null),
    db.from('products').select('id,name,publication,effective_price_xof,promotional_price_xof,categories(name,is_visible),product_images!product_images_product_id_fkey(asset_path,is_primary,sort_order),product_variants!product_variants_product_id_fkey(id)')
      .eq('product_variants.is_active',true).not('product_variants.promotional_price_xof','is',null)
      .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(4)
      .order('is_primary',{referencedTable:'product_images',ascending:false})
      .order('sort_order',{referencedTable:'product_images'}).limit(1,{referencedTable:'product_images'})
      .limit(1,{referencedTable:'product_variants'}).overrideTypes<RecentRow[],{merge:false}>(),
    db.from('store_settings').select('whatsapp_number,instagram_username,snapchat_username').eq('singleton',true).maybeSingle(),
  ])
  if ([total,online,promos,variantPromos,recent,settings].some(result => result.error)
    || total.count === null || online.count === null || promos.count === null || variantPromos.count === null
    || !recent.data) {
    throw createError({statusCode:503,statusMessage:'dashboard_unavailable'})
  }

  return {
    counts:{total:total.count, online:online.count, hidden:Math.max(0,total.count-online.count), promotion:promos.count+variantPromos.count},
    recent:recent.data.map(product => {
      const category = product.categories
      const asset = product.product_images[0]?.asset_path
      const state: WorkspaceProduct['state'] = product.publication === 'published'
        ? category.is_visible ? 'online' : 'hidden'
        : product.publication === 'archived' ? 'archived' : 'draft'
      return {
        id:product.id, name:product.name, category:category.name, price:product.effective_price_xof,
        image:asset && /^\/images\/[\w./-]+$/.test(asset) && !asset.includes('..') ? asset : null,
        state, promotion:state !== 'archived' && (product.promotional_price_xof !== null || product.product_variants.length > 0),
      }
    }),
    readiness:{
      whatsapp:settings.data?.whatsapp_number ?? null,
      social:settings.data ? Number(/^[a-zA-Z0-9_](?:[a-zA-Z0-9_.]{0,28}[a-zA-Z0-9_])?$/.test(settings.data.instagram_username ?? ''))
        + Number(/^[a-zA-Z][a-zA-Z0-9._-]{2,14}$/.test(settings.data.snapchat_username ?? '')) : null,
      catalog:online.count > 0,
    },
  }
}
