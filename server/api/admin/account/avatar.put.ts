import { createError, defineEventHandler } from 'h3'
import { accountMutation } from '../../../utils/admin-account'
import { adminAvatarBucket, adminAvatarPath } from '../../../utils/admin-avatar'
import { hasAdminSession, privilegedClient } from '../../../utils/admin-auth'
import { boundedMediaBody, optimizeCatalogImage } from '../../../utils/validated-image'

export default defineEventHandler(async event => {
  const { user, sessionId } = await accountMutation(event)
  const bytes = await boundedMediaBody(event, 4 * 1024 * 1024)
  const picture = await optimizeCatalogImage(bytes, { size: 384, minSize: 64, fit: 'cover' })
  if (!await hasAdminSession(event, user.id, sessionId)) {
    throw createError({ statusCode: 403, statusMessage: 'access_denied' })
  }

  const db = privilegedClient(event)
  const { data, error } = await db.storage.from(adminAvatarBucket).upload(adminAvatarPath(user.id), picture, {
    contentType: 'image/webp', cacheControl: '0', upsert: true,
  })
  if (error || !data) throw createError({ statusCode: 503, statusMessage: 'avatar_save_failed' })
  return { avatarVersion: crypto.randomUUID() }
})
