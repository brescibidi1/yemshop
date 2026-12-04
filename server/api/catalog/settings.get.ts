import { defineEventHandler, setResponseHeader, createError } from 'h3'
import { privilegedClient } from '../../utils/admin-auth'
import { publicStoreSettings, readStoreSettings } from '../../utils/store-settings'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  try {
    const row = await readStoreSettings(privilegedClient(event))
    return { settings: row ? publicStoreSettings(row) : null }
  } catch { throw createError({ statusCode: 503, statusMessage: 'Store settings unavailable' }) }
})
