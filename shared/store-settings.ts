export const receptionModes = ['delivery', 'pickup'] as const
export type Reception = typeof receptionModes[number]
export type SocialPlatform = 'instagram' | 'snapchat'
export type SettingsGroup = 'identity' | 'whatsapp' | 'orders' | 'social' | 'returns' | Reception

export interface StoreSettings {
  store_name: string
  country_code: string
  contact_email: string | null
  whatsapp_number: string | null
  ordering_enabled: boolean
  instagram_username: string | null
  snapchat_username: string | null
  delivery_enabled: boolean
  delivery_information: string | null
  pickup_enabled: boolean
  pickup_information: string | null
  returns_information: string | null
  updated_at: string
}

export interface PublicStoreSettings {
  name: string
  countryCode: string | null
  returnsInformation: string | null
  email: string | null
  whatsapp: string | null
  acceptingOrders: boolean
  instagram: string | null
  snapchat: string | null
  delivery: { enabled: boolean; information: string | null }
  pickup: { enabled: boolean; information: string | null }
}

export const settingsLimits = { name: 100, email: 254, information: 1500 }

export function nationalPhone(input: string) {
  const digits = input.replace(/\D/g, '')
  if (input.trim().startsWith('+') && !digits.startsWith('229')) return digits
  if (digits.startsWith('00229')) return digits.slice(5)
  return digits.startsWith('229') && (input.trim().startsWith('+') || digits.length > 10) ? digits.slice(3) : digits
}

export function formatPhone(digits: string) {
  return digits.match(/.{1,2}/g)?.join(' ') ?? ''
}

export function normalizeCustomerPhone(digits: string) {
  return /^01\d{8}$/.test(digits) ? '+229' + digits : ''
}

export function normalizeStorePhone(raw: string) {
  const input = raw.trim().replace(/[\s().-]/g, '')
  if (!/^(?:(?:\+|00)?229)?01\d{8}$/.test(input)) return ''
  return normalizeCustomerPhone(nationalPhone(input))
}

export function formattedStorePhone(number: string) {
  const normalized = normalizeStorePhone(number)
  return normalized ? '+229 ' + formatPhone(normalized.slice(4)) : ''
}

export function whatsappUrl(number: string | null | undefined) {
  const normalized = number && normalizeStorePhone(number)
  return normalized ? 'https://wa.me/' + normalized.slice(1) : ''
}

const socialPatterns = {
  instagram: /^[a-zA-Z0-9_](?:[a-zA-Z0-9_.]{0,28}[a-zA-Z0-9_])?$/,
  snapchat: /^[a-zA-Z][a-zA-Z0-9._-]{2,14}$/,
}
const instagramReserved = new Set(['accounts', 'direct', 'explore', 'p', 'reel', 'reels', 'stories', 'tv'])

export function normalizeSocial(platform: SocialPlatform, raw: string) {
  let handle = raw.trim().replace(/^@/, '')
  const host = platform + '.com'
  if (handle.includes('/')) {
    try {
      const url = new URL(handle)
      if (url.protocol !== 'https:' || ![host, 'www.' + host].includes(url.host) || url.username || url.password) return ''
      const path = platform === 'instagram' ? /^\/([^/]+)\/?$/ : /^\/add\/([^/]+)\/?$/
      handle = path.exec(url.pathname)?.[1] ?? ''
    } catch { return '' }
  }
  return socialPatterns[platform].test(handle) && (platform !== 'instagram' || !instagramReserved.has(handle.toLowerCase())) ? handle : ''
}

export function socialUrl(platform: SocialPlatform, raw: string | null | undefined) {
  const handle = raw && normalizeSocial(platform, raw)
  if (!handle) return ''
  return platform === 'instagram' ? 'https://www.instagram.com/' + handle + '/' : 'https://www.snapchat.com/add/' + handle
}

export function validContactEmail(raw: string) {
  return raw.length <= settingsLimits.email && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,63}$/.test(raw)
    && !raw.includes('..')
}

export function orderRequirements(settings: StoreSettings) {
  return {
    whatsapp: !normalizeStorePhone(settings.whatsapp_number ?? ''),
    reception: !settings.delivery_enabled && !settings.pickup_enabled,
  }
}

export function ordersAccepted(settings: StoreSettings) {
  const requirements = orderRequirements(settings)
  return settings.ordering_enabled && !requirements.whatsapp && !requirements.reception
}
