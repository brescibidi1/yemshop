import type { AdminSession } from '~~/shared/admin-validation'

export function useAdminSession() {
  const event = useRequestEvent()
  return async () => {
    if (import.meta.server && event) {
      const readSession = event.context.readAdminSession as (() => Promise<AdminSession>) | undefined
      if (!readSession) throw new Error('Admin session reader unavailable')
      return readSession()
    }
    return $fetch<AdminSession>('/api/admin/auth/session')
  }
}
