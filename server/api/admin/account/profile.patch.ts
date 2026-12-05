import { createError, defineEventHandler, readBody } from 'h3'
import { accountFields, accountMutation } from '../../../utils/admin-account'
import { authError } from '../../../utils/admin-auth'
import { normalizeAdminName } from '~~/shared/admin-validation'

export default defineEventHandler(async event => {
  const { client, user } = await accountMutation(event)
  const body = await readBody(event)
  if (!accountFields(body, ['name'])) throw createError({ statusCode: 400, statusMessage: 'invalid_account' })
  const name = normalizeAdminName(body.name)
  if (!name) throw createError({ statusCode: 400, statusMessage: 'invalid_name' })

  const { data, error } = await client.auth.updateUser({ data: { display_name: name } })
  if (error) authError(error, 'profile_failed')
  if (data.user?.id !== user.id || data.user.user_metadata.display_name !== name) {
    throw createError({ statusCode: 503, statusMessage: 'profile_failed' })
  }
  return { name }
})
