import type { privilegedClient } from './admin-auth'
import { normalizeSocial, normalizeStorePhone, ordersAccepted, validContactEmail, type PublicStoreSettings, type StoreSettings } from '~~/shared/store-settings'

export const storeFields = 'store_name,country_code,contact_email,whatsapp_number,instagram_username,snapchat_username,delivery_enabled,delivery_information,pickup_enabled,pickup_information,returns_information,ordering_enabled,updated_at'

export async function readStoreSettings(db: ReturnType<typeof privilegedClient>) {
  const { data, error } = await db.from('store_settings').select(storeFields).eq('singleton', true).maybeSingle()
  if (error) throw error
  return data as StoreSettings | null
}

export function publicStoreSettings(row: StoreSettings): PublicStoreSettings {
  const email = row.contact_email?.trim()
  return {
    name: row.store_name,
    countryCode: /^[A-Z]{2}$/.test(row.country_code) ? row.country_code : null,
    returnsInformation: row.returns_information?.trim() || null,
    email: email && validContactEmail(email) ? email : null,
    whatsapp: normalizeStorePhone(row.whatsapp_number ?? '') || null,
    acceptingOrders: ordersAccepted(row),
    instagram: normalizeSocial('instagram', row.instagram_username ?? '') || null,
    snapchat: normalizeSocial('snapchat', row.snapchat_username ?? '') || null,
    delivery: { enabled: row.delivery_enabled, information: row.delivery_enabled ? row.delivery_information : null },
    pickup: { enabled: row.pickup_enabled, information: row.pickup_enabled ? row.pickup_information : null },
  }
}
