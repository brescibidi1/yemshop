import { createError, defineEventHandler, getHeader, readBody, setResponseHeader } from 'h3'
import { inventoryActions, inventoryId, inventoryPageSize, type InventoryAction } from '~~/shared/admin-inventory'
import { adminOrigin, privilegedClient, requireAdminSession } from '../../utils/admin-auth'

export default defineEventHandler(async event => {
  setResponseHeader(event,'Cache-Control','private, no-store')
  const origin=getHeader(event,'origin')
  if(!origin || origin!==adminOrigin(event)) throw createError({statusCode:403,statusMessage:'invalid_origin'})
  await requireAdminSession(event)
  const body=await readBody<{action?:unknown; ids?:unknown}>(event)
  if(!Array.isArray(body?.ids) || !body.ids.length || body.ids.length>inventoryPageSize
    || body.ids.some(id=>typeof id!=='string'||!inventoryId.test(id))
    || new Set(body.ids.map(id=>id.toLowerCase())).size!==body.ids.length
    || typeof body.action!=='string' || !inventoryActions.includes(body.action as InventoryAction)) {
    throw createError({statusCode:400,statusMessage:'invalid_inventory_batch'})
  }
  const {data,error}=await privilegedClient(event).rpc('admin_change_publication',{ids:body.ids,action:body.action})
  if(error?.message==='inventory_configuration_incomplete') throw createError({statusCode:409,statusMessage:error.message})
  if(error?.code==='P0001') throw createError({statusCode:409,statusMessage:error.message==='inventory_category_hidden'?'inventory_category_hidden':'inventory_state_conflict'})
  if(error || data!==body.ids.length) throw createError({statusCode:503,statusMessage:'inventory_unavailable'})
  return {changed:data as number}
})
