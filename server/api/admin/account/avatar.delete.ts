import { createError, defineEventHandler } from 'h3'
import { accountMutation } from '../../../utils/admin-account'
import { adminAvatarBucket, adminAvatarPath } from '../../../utils/admin-avatar'
import { privilegedClient } from '../../../utils/admin-auth'

export default defineEventHandler(async event => {
  const { user } = await accountMutation(event)
  const { error } = await privilegedClient(event).storage.from(adminAvatarBucket).remove([adminAvatarPath(user.id)])
  if (error) throw createError({ statusCode: 503, statusMessage: 'avatar_save_failed' })
  return { avatarVersion: null }
})
