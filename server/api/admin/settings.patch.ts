import { defineEventHandler, getHeader, readBody } from 'h3'
import { normalizeSocial, normalizeStorePhone, orderRequirements, settingsLimits, validContactEmail, type StoreSettings } from '~~/shared/store-settings'
import { timestampPattern } from '~~/shared/promotions'
import { studioClient, studioError } from '../../utils/product-studio'
import { readStoreSettings, storeFields } from '../../utils/store-settings'

const invalid = () => studioError(400, 'settings_invalid')

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid()
  return value as Record<string, unknown>
}

function fields(input: Record<string, unknown>, ...allowed: string[]) {
  if (Object.keys(input).length !== allowed.length || !allowed.every(key => Object.hasOwn(input, key))) invalid()
}

function string(value: unknown, max: number, multiline = false) {
  if (typeof value !== 'string' || value.length > max || (multiline ? /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/ : /[\x00-\x1F\x7F]/).test(value)) return invalid()
  return value.replace(/\r\n?/g, '\n').trim()
}

function boolean(value: unknown) {
  if (typeof value !== 'boolean') return invalid()
  return value
}

function changes(group: unknown, values: Record<string, unknown>): Partial<StoreSettings> {
  switch (group) {
    case 'identity': {
      fields(values, 'name', 'email')
      const name = string(values.name, settingsLimits.name)
      const email = string(values.email, settingsLimits.email)
      if (!name || (email && !validContactEmail(email))) return invalid()
      return { store_name: name, contact_email: email || null }
    }
    case 'whatsapp': {
      fields(values, 'number')
      const input = string(values.number, 40)
      const number = normalizeStorePhone(input)
      if (input && !number) return invalid()
      return { whatsapp_number: number || null }
    }
    case 'orders':
      fields(values, 'enabled')
      return { ordering_enabled: boolean(values.enabled) }
    case 'social': {
      fields(values, 'instagram', 'snapchat')
      const instagram = string(values.instagram, 240)
      const snapchat = string(values.snapchat, 240)
      const handleA = normalizeSocial('instagram', instagram)
      const handleB = normalizeSocial('snapchat', snapchat)
      if ((instagram && !handleA) || (snapchat && !handleB)) return invalid()
      return { instagram_username: handleA || null, snapchat_username: handleB || null }
    }
    case 'returns':
      fields(values, 'information')
      return { returns_information: string(values.information, settingsLimits.information, true) || null }
    case 'delivery':
    case 'pickup': {
      fields(values, 'enabled', 'information')
      const enabled = boolean(values.enabled)
      const information = string(values.information, settingsLimits.information)
      return group === 'delivery' ? { delivery_enabled: enabled, delivery_information: information || null }
        : { pickup_enabled: enabled, pickup_information: information || null }
    }
    default: return invalid()
  }
}

export default defineEventHandler(async event => {
  const db = await studioClient(event, true)
  if (Number(getHeader(event, 'content-length')) > 10000) studioError(413, 'settings_invalid')
  const body = object(await readBody(event))
  if (body.group === 'initialize') {
    fields(body, 'group')
    const { error } = await db.from('store_settings').upsert({ singleton: true }, { onConflict: 'singleton', ignoreDuplicates: true })
    if (error) studioError(503, 'settings_save_failed')
    return { settings: await readStoreSettings(db).catch(() => studioError(503, 'settings_load_failed')) }
  }

  fields(body, 'group', 'version', 'values')
  if (typeof body.version !== 'string' || !timestampPattern.test(body.version) || !Number.isFinite(Date.parse(body.version))) return invalid()
  const patch = changes(body.group, object(body.values))
  const current = await readStoreSettings(db).catch(() => studioError(503, 'settings_load_failed'))
  if (!current || current.updated_at !== body.version) studioError(409, 'settings_conflict')
  const next = { ...current, ...patch }
  const missing = orderRequirements(next)
  if (next.ordering_enabled && (missing.whatsapp || missing.reception)) {
    studioError(422, missing.whatsapp ? 'settings_requires_whatsapp' : 'settings_requires_reception')
  }
  const { data, error } = await db.from('store_settings').update(patch).eq('singleton', true)
    .eq('updated_at', body.version).select(storeFields).maybeSingle()
  if (error) studioError(error.code === '23514' ? 422 : 503, 'settings_save_failed')
  if (!data) studioError(409, 'settings_conflict')
  return { settings: data as StoreSettings }
})
