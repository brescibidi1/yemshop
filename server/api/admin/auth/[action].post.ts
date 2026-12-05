import { createError, defineEventHandler, getRouterParam, readBody, setResponseHeader } from 'h3'
import { activationLinkOwner, adminAccess, adminClient, adminFlow, adminIdentity, admitAdminSession, allowAdminRecovery, authError, clearAdminFlow, clearAdminLink, clearAdminSession, hasAdminSession, invalidateAdminSessions, pendingAdminLink, requireAdminOrigin, setAdminFlow } from '../../../utils/admin-auth'

import { ADMIN_PASSWORD_MIN, validAdminEmail } from '~~/shared/admin-validation'

export default defineEventHandler(async (event) => {
  setResponseHeader(event,'Cache-Control','private, no-store')
  const trustedOrigin = requireAdminOrigin(event)

  const action = getRouterParam(event,'action')
  const allowed = ['login','logout','forgot','verify','activate','reset']
  if (!allowed.includes(action ?? '')) throw createError({statusCode:404})
  const body = await readBody<Record<string, unknown>>(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const client = adminClient(event)

  if (action === 'logout') {
    const { data: { session }, error: readError } = await client.auth.getSession()
    if (readError && readError.name !== 'AuthSessionMissingError' && readError.code !== 'refresh_token_not_found') authError(readError, 'invalid_session')
    if (session) {
      const { error } = await client.auth.admin.signOut(session.access_token, 'local')
      if (error && error.code !== 'session_not_found') authError(error, 'invalid_session')
    }
    clearAdminSession(event)
    clearAdminFlow(event)
    clearAdminLink(event)
    return {ok:true}
  }

  if (action === 'forgot') {
    if (!validAdminEmail(email)) throw createError({statusCode:400,statusMessage:'invalid_email'})
    if (await allowAdminRecovery(event,email)) {
      const { error } = await client.auth.resetPasswordForEmail(email,{redirectTo:trustedOrigin + '/admin/callback'})
      if (error && error.code !== 'user_not_found' && error.status !== 429) {
        console.warn('Admin recovery email could not be requested')
      }
    }
    return {ok:true}
  }

  if (action === 'login') {
    if (!validAdminEmail(email) || !password || password.length > 256) throw createError({statusCode:400,statusMessage:'invalid_credentials'})
    const { error } = await client.auth.signInWithPassword({email,password})
    if (error) authError(error,'invalid_credentials')
    const identity = await adminIdentity(client)
    if (!identity || !await admitAdminSession(event,identity.user.id,identity.sessionId)) {
      await client.auth.signOut({scope:'local'})
      throw createError({statusCode:403,statusMessage:'access_denied'})
    }
    clearAdminFlow(event)
    return {ok:true}
  }

  if (action === 'verify') {
    const link = pendingAdminLink(event)
    if (!link) throw createError({statusCode:400,statusMessage:'invalid_link'})
    const linkOwner = link.type === 'activation' ? await activationLinkOwner(event,link.hash) : null
    if (link.type === 'activation' && !linkOwner) {
      clearAdminLink(event)
      throw createError({statusCode:400,statusMessage:'invalid_link'})
    }
    const flow = link.type === 'activation' ? 'invite' : link.type
    const otpType = link.type === 'activation' ? 'magiclink' : link.type
    const { data, error } = await client.auth.verifyOtp({token_hash:link.hash,type:otpType})
    if (error) {
      if (error.status && error.status < 500 && error.status !== 429) clearAdminLink(event)
      authError(error,'invalid_link')
    }
    clearAdminLink(event)
    const identity = await adminIdentity(client)
    const access = identity && await adminAccess(event,identity.user.id)
    if (!data.session || !identity || (linkOwner && linkOwner !== identity.user.id)
      || access !== (flow === 'invite' ? 'pending' : 'active')) {
      await client.auth.signOut({scope:'local'})
      throw createError({statusCode:400,statusMessage:'invalid_link'})
    }
    await setAdminFlow(event,client,data.session,flow)
    return {ok:true, flow}
  }

  const identity = await adminIdentity(client)
  const flow = action === 'activate' ? 'invite' : 'recovery'
  if (!identity || await adminFlow(event,identity.sessionId) !== flow) {
    throw createError({statusCode:403,statusMessage:'invalid_link'})
  }
  const access = await adminAccess(event,identity.user.id)
  if (flow === 'invite' && access === 'active' && await hasAdminSession(event,identity.user.id,identity.sessionId)) {
    clearAdminFlow(event)
    return {ok:true}
  }
  if (access !== (flow === 'invite' ? 'pending' : 'active')) throw createError({statusCode:403,statusMessage:'invalid_link'})
  if (password.length < ADMIN_PASSWORD_MIN || password.length > 128) throw createError({statusCode:400,statusMessage:'weak_password'})
  if (password !== body?.confirmation) throw createError({statusCode:400,statusMessage:'password_mismatch'})
  if (flow === 'invite' && (!name || name.length > 100)) throw createError({statusCode:400,statusMessage:'invalid_name'})
  if (flow === 'recovery') await invalidateAdminSessions(event,identity.user.id)
  const { error } = await client.auth.updateUser(flow === 'invite' ? {password,data:{display_name:name}} : {password})
  if (error && !(flow === 'invite' && error.code === 'same_password')) authError(error,'auth_unavailable')
  if (flow === 'invite' && !await admitAdminSession(event,identity.user.id,identity.sessionId,true)) {
    throw createError({statusCode:503,statusMessage:'auth_unavailable'})
  }
  if (flow === 'recovery') {
    try {
      const [invalidation, logout] = await Promise.allSettled([
        invalidateAdminSessions(event,identity.user.id),
        client.auth.signOut({scope:'global'}),
      ])
      if (invalidation.status === 'rejected' || logout.status === 'rejected' || logout.value.error) {
        throw new Error('Session revocation failed')
      }
    } catch {
      console.warn('Admin password changed, but session revocation did not complete')
      throw createError({statusCode:503,statusMessage:'password_changed_revocation_failed'})
    } finally {
      clearAdminSession(event)
      clearAdminFlow(event)
    }
  }
  clearAdminFlow(event)
  return {ok:true}
})
