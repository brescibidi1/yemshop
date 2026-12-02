export const ADMIN_PASSWORD_MIN = 12

export function validAdminEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}
export interface AdminSession {
  authorized: boolean
  flow: 'invite' | 'recovery' | null
  email: string | null
  pending: 'invite' | 'recovery' | null
  account?: { name: string; email: string }
}
