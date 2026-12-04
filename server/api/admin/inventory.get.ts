import { createError, defineEventHandler, getQuery, setResponseHeader } from 'h3'
import { inventoryAvailability, inventoryId, inventorySorts, inventoryTabs, type Inventory } from '~~/shared/admin-inventory'
import { privilegedClient, requireAdminSession } from '../../utils/admin-auth'
import { resolveInventoryCovers } from '../../utils/inventory-covers'

export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','private, no-store')
  await requireAdminSession(event)
  const params=getQuery(event)
  const read=(key:string)=> {
    const value=params[key]
    if(value===undefined) return ''
    if(typeof value!=='string') throw createError({statusCode:400,statusMessage:'invalid_inventory_query'})
    return value
  }
  const invalid=()=>createError({statusCode:400,statusMessage:'invalid_inventory_query'})
  function choice(key:string, allowed:readonly string[], fallback:string) {
    const value=read(key)
    if(value && !allowed.includes(value)) throw invalid()
    return value || fallback
  }
  function integer(key:string, ceiling:number) {
    const value=read(key)
    if(!value) return null
    if(!/^\d+$/.test(value) || Number(value)>ceiling) throw invalid()
    return Number(value)
  }
  const needle=read('q').trim()
  const category=read('category')
  const minimum=integer('min',2147483647), maximum=integer('max',2147483647)
  if(needle.length>100 || (category && !inventoryId.test(category)) || (minimum!==null && maximum!==null && minimum>maximum)) throw invalid()
  const db=privilegedClient(event)
  const {data,error}=await db.rpc('admin_inventory',{
    needle,category:category||null,tab:choice('tab',inventoryTabs,'all'),
    availability_filter:choice('availability',inventoryAvailability,''),promotion_only:choice('promo',['1'],'')==='1',
    minimum,maximum,ordering:choice('sort',inventorySorts,'newest'),requested_page:integer('page',100000)||1,
  })
  if(error || !data) throw createError({statusCode:503,statusMessage:'inventory_unavailable'})
  const inventory=data as Inventory
  return {...inventory, products:await resolveInventoryCovers(db,inventory.products)}
})
