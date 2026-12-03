import { defineEventHandler, readBody } from 'h3'
import { configId, configVersion } from '../../utils/product-configuration'
import { studioClient, studioError, studioFields } from '../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  const body = await readBody(event)
  const id = configId(body?.product)
  const transition = await db.rpc('admin_publish_studio_product', { target:id, expected:configVersion(body?.version) })
  if (transition.error?.message === 'inventory_category_hidden') studioError(409,'hiddenCategory')
  if (transition.error?.message === 'inventory_configuration_incomplete') studioError(409,'publicationIncomplete')
  if (transition.error?.code === 'P0001') studioError(409,'staleProduct')
  if (transition.error) studioError(503,'publicationFailed')
  const { data, error } = await db.from('products').select(studioFields).eq('id',id).single()
  if (error || !data) studioError(503,'publicationFailed')
  return data
})
