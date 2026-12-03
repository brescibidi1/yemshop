import { defineEventHandler, getHeader, readBody } from 'h3'
import type { ConfigurationResult } from '~~/shared/product-configuration'
import { configId, configurationPayload, configVersion, confirmedIds } from '../../utils/product-configuration'
import { studioClient, studioError } from '../../utils/product-studio'

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  if (Number(getHeader(event,'content-length')) > 180000) studioError(413,'invalidConfiguration')
  const body = await readBody(event)
  const target = configId(body?.product)
  const { data, error } = body?.enableCategory === true
    ? await db.rpc('admin_enable_product_category', { target, expected: configVersion(body.version) })
    : await db.rpc('admin_save_product_configuration', {
        target, expected: configVersion(body?.version),
        configuration: configurationPayload(body?.configuration), confirmed_removals: confirmedIds(body?.confirmedRemovals),
      })
  if (error?.message === 'configuration_conflict') studioError(409,'staleProduct')
  if (error?.code === '23505') studioError(409,'configurationDuplicate')
  if (error?.code === 'P0001' || error?.code === '23514' || error?.code === '23503') studioError(409,'invalidConfiguration')
  if (error || !data) studioError(503,'configurationFailed')
  return data as ConfigurationResult | string
})
