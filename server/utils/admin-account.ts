import { createError, getRequestURL, setResponseHeader, type H3Event } from 'h3'
import { adminClient, requireAdminOrigin, requireAdminSession } from './admin-auth'

export async function accountMutation(event: H3Event) {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  requireAdminOrigin(event)
  // Ownership comes exclusively from the verified cookie session.
  if (getRequestURL(event).search) throw createError({ statusCode: 400, statusMessage: 'invalid_account' })
  const client = adminClient(event)
  const identity = await requireAdminSession(event, client)
  return { ...identity, client }
}

export function accountFields(body: unknown, fields: string[]): body is Record<string, unknown> {
  return Boolean(body && typeof body === 'object' && !Array.isArray(body) &&
    Object.keys(body).length === fields.length && fields.every(field => Object.hasOwn(body, field)))
}
