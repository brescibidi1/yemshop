import { createError, defineEventHandler, readBody } from 'h3'
import { accountFields, accountMutation } from '../../../utils/admin-account'
import { authError } from '../../../utils/admin-auth'

export default defineEventHandler(async event => {
  const { client } = await accountMutation(event)
  if (!accountFields(await readBody(event), [])) throw createError({ statusCode: 400, statusMessage: 'invalid_account' })
  const { data: { session } } = await client.auth.getSession()
  if (!session) throw createError({ statusCode: 403, statusMessage: 'access_denied' })

  // GoTrue deletes the other auth.sessions rows and their admissions cascade.
  const { error } = await client.auth.admin.signOut(session.access_token, 'others')
  if (error) authError(error, 'sessions_failed')
  return { ok: true }
})
