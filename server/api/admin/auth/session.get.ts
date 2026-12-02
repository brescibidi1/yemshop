import { defineEventHandler, getCookie, setResponseHeader } from 'h3'
import { adminAccess, adminClient, adminFlow, adminIdentity, hasAdminSession, pendingAdminLink } from '../../../utils/admin-auth'

export default defineEventHandler(async (event) => {
  setResponseHeader(event,'Cache-Control','private, no-store')
  const linkType = pendingAdminLink(event)?.type
  const pending = linkType === 'activation' ? 'invite' : linkType ?? null
  if (!getCookie(event,'yem-admin-session') && !getCookie(event,'yem-admin-session.0')) {
    return { authorized:false, flow:null, email:null, pending }
  }
  const identity = await adminIdentity(adminClient(event))
  if (!identity) return { authorized:false, flow:null, email:null, pending }
  const marker = await adminFlow(event,identity.sessionId)
  const access = marker ? await adminAccess(event,identity.user.id) : null
  const flow = (marker === 'invite' && access === 'pending') || (marker === 'recovery' && access === 'active') ? marker : null
  const authorized = marker !== 'recovery' && await hasAdminSession(event,identity.user.id,identity.sessionId)
  return { authorized, flow, email:flow === 'invite' ? identity.user.email ?? null : null, pending }
})
