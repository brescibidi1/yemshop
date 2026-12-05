export const ADMIN_PASSWORD_MIN = 12
export const ADMIN_NAME_MAX = 100

export function normalizeAdminName(value: unknown) {
  if (typeof value !== 'string' || /[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(value)) return ''
  const name = value.trim().replace(/\s+/g, ' ')
  return name.length <= ADMIN_NAME_MAX ? name : ''
}

export interface AdminAccount {
  name: string
  email: string
  avatarVersion?: string | null
}

export function validAdminEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}
export interface AdminSession {
  authorized: boolean
  flow: 'invite' | 'recovery' | null
  email: string | null
  pending: 'invite' | 'recovery' | null
  account?: AdminAccount
}
