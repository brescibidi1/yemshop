import { createError, defineEventHandler, setResponseHeaders } from 'h3'
import { adminAvatarBucket, adminAvatarPath } from '../../../utils/admin-avatar'
import { privilegedClient, requireAdminSession } from '../../../utils/admin-auth'

export default defineEventHandler(async event => {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  })
  const { user } = await requireAdminSession(event)
  const { data, error } = await privilegedClient(event).storage.from(adminAvatarBucket).download(adminAvatarPath(user.id), {}, { cache: 'no-store' })
  if (error) throw createError({ statusCode: 'status' in error && Number(error.status) === 404 ? 404 : 503 })
  return new Response(data, { headers: { 'Content-Type': 'image/webp' } })
})
