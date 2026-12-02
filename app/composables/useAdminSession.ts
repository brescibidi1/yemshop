import type { AdminSession } from '~~/shared/admin-validation'

export function useAdminSession() {
  const fetch = useRequestFetch()
  const event = useRequestEvent()
  return async () => {
    const response = await fetch.raw<AdminSession>('/api/admin/auth/session')
    if (import.meta.server && event) {
      const { appendResponseHeader } = await import('h3')
      for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event,'set-cookie',cookie)
    }
    return response._data!
  }
}
