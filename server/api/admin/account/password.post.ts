import { createError, defineEventHandler, readBody } from 'h3'
import { ADMIN_PASSWORD_MIN, validAdminEmail } from '~~/shared/admin-validation'
import { accountFields, accountMutation } from '../../../utils/admin-account'
import {
  authError, clearAdminFlow, clearAdminLink, clearAdminSession, detachedAuthClient, hasAdminSession, invalidateAdminSessions,
} from '../../../utils/admin-auth'

export default defineEventHandler(async event => {
  const { user, sessionId } = await accountMutation(event)
  const body = await readBody(event)
  if (!accountFields(body, ['current', 'password', 'confirmation'])) {
    throw createError({ statusCode: 400, statusMessage: 'invalid_account' })
  }
  const { current, password, confirmation } = body
  if (typeof current !== 'string' || !current || current.length > 256) {
    throw createError({ statusCode: 400, statusMessage: 'invalid_current_password' })
  }
  if (typeof password !== 'string' || password.length < ADMIN_PASSWORD_MIN || password.length > 128) {
    throw createError({ statusCode: 400, statusMessage: 'weak_password' })
  }
  if (password !== confirmation) throw createError({ statusCode: 400, statusMessage: 'password_mismatch' })
  if (password === current) throw createError({ statusCode: 400, statusMessage: 'same_password' })
  if (!user.email || !validAdminEmail(user.email)) throw createError({ statusCode: 403, statusMessage: 'access_denied' })

  // This short-lived password proof has no cookies and is never admitted to the régie.
  const proof = detachedAuthClient(event)
  const { data, error } = await proof.auth.signInWithPassword({ email: user.email, password: current })
  if (error) authError(error, 'invalid_current_password')
  const token = data.session?.access_token
  if (!token) throw createError({ statusCode: 503, statusMessage: 'auth_unavailable' })

  let changed = false
  try {
    if (data.user?.id !== user.id || !await hasAdminSession(event, user.id, sessionId)) {
      throw createError({ statusCode: 403, statusMessage: 'access_denied' })
    }
    const result = await proof.auth.updateUser({ password, current_password: current })
    if (result.error) authError(result.error, result.error.code === 'current_password_mismatch' ? 'invalid_current_password' : 'password_failed')
    changed = true
    const [registry, auth] = await Promise.allSettled([
      invalidateAdminSessions(event, user.id),
      proof.auth.admin.signOut(token, 'global'),
    ])
    const sessionsRevoked = registry.status === 'fulfilled' && auth.status === 'fulfilled' && !auth.value.error
    if (!sessionsRevoked) console.warn('Admin account password changed, but session revocation needs verification')
    return { ok: true, sessionsRevoked }
  } finally {
    if (changed) {
      clearAdminSession(event)
      clearAdminFlow(event)
      clearAdminLink(event)
    } else {
      try { await proof.auth.admin.signOut(token, 'local') } catch { /* The proof has no admission or browser cookies. */ }
    }
  }
})
