import { defineEventHandler } from 'h3'
import { studioClient, studioError } from '../../utils/product-studio'
import { readStoreSettings } from '../../utils/store-settings'

export default defineEventHandler(async event => {
  const db = await studioClient(event)
  try { return { settings: await readStoreSettings(db) } }
  catch { studioError(503, 'settings_load_failed') }
})
