import { createServerClient } from '@supabase/ssr'
import { createClient, type AuthError, type Session } from '@supabase/supabase-js'
import { createError, deleteCookie, getCookie, getHeader, getRequestURL, parseCookies, setCookie, setResponseHeader, type H3Event } from 'h3'
import { useRuntimeConfig } from '#imports'
import type { AdminSession } from '~~/shared/admin-validation'
import { readAvatarVersion } from './admin-avatar'

type Flow = 'invite' | 'recovery'
type LinkType = Flow | 'activation'
type Marker = { type: Flow; sessionId: string; exp: number }
const sessionCookie = 'yem-admin-session'
const flowCookie = 'yem-admin-flow'
const linkCookie = 'yem-admin-link'
const flowAge = 600

function authConfig(event: H3Event) {
  const config = useRuntimeConfig(event)
  if (!config.supabaseUrl || !config.supabasePublishableKey || !config.supabaseSecretKey) {
    throw createError({ statusCode:503, statusMessage:'auth_unavailable' })
  }
  return config
}

function cookies(event: H3Event) {
  return { path:'/', httpOnly:true, sameSite:'lax' as const, secure: !import.meta.dev || getRequestURL(event).protocol === 'https:' }
}

export function adminClient(event: H3Event) {
  const config = authConfig(event)
  return createServerClient(config.supabaseUrl, config.supabasePublishableKey, {
    cookieOptions: { ...cookies(event), name:sessionCookie },
    cookies: {
      getAll: () => Object.entries(parseCookies(event)).map(([name,value]) => ({name,value})),
      setAll: (values) => {
        setResponseHeader(event, 'Cache-Control', 'private, no-store')
        for (const {name,value,options} of values) setCookie(event,name,value,{...options,...cookies(event)})
      },
    },
  })
}

export function detachedAuthClient(event: H3Event) {
  const config = authConfig(event)
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
}

export function privilegedClient(event: H3Event) {
  const config = authConfig(event)
  return createClient(config.supabaseUrl, config.supabaseSecretKey, {
    auth: { autoRefreshToken:false, persistSession:false, detectSessionInUrl:false },
  })
}

export async function adminAccess(event: H3Event, id: string) {
  const { data, error } = await privilegedClient(event).rpc('admin_access', { account_id:id })
  if (error) throw createError({ statusCode:503, statusMessage:'auth_unavailable' })
  return data
}

async function adminRpc(event: H3Event, name: string, args: Record<string, unknown>) {
  const { data, error } = await privilegedClient(event).rpc(name, args)
  if (error) throw createError({ statusCode:503, statusMessage:'auth_unavailable' })
  return data
}

export async function admitAdminSession(event: H3Event, id: string, sessionId: string, finishActivation = false) {
  return await adminRpc(event, 'admit_admin_session', {
    account_id:id, auth_session_id:sessionId, finish_activation:finishActivation,
  }) === true
}

export async function hasAdminSession(event: H3Event, id: string, sessionId: string) {
  return await adminRpc(event, 'admin_session_active', {account_id:id, auth_session_id:sessionId}) === true
}

export async function requireAdminSession(event: H3Event, client = adminClient(event)) {
  const identity = await adminIdentity(client)
  if (!identity || await adminFlow(event, identity.sessionId) === 'recovery' || !await hasAdminSession(event, identity.user.id, identity.sessionId)) {
    throw createError({statusCode:403,statusMessage:'access_denied'})
  }
  return identity
}

export async function invalidateAdminSessions(event: H3Event, id: string) {
  await adminRpc(event, 'invalidate_admin_sessions', {account_id:id})
}

export async function activationLinkOwner(event: H3Event, hash: string) {
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(hash))
  return await adminRpc(event, 'admin_activation_link_owner', {
    link_digest:hex(digest),
  })
}

export async function allowAdminRecovery(event: H3Event, email: string) {
  const encodedEmail = new TextEncoder().encode(email)
  const digest = await crypto.subtle.sign('HMAC',await hmacKey(event,'recovery-email'),encodedEmail)
  return await adminRpc(event, 'allow_admin_recovery', {email_address:email, email_digest:hex(digest)}) === true
}

export function authError(error: AuthError, fallback: string) {
  if (error.status === 429) throw createError({ statusCode:429, statusMessage:'rate_limit' })
  if (!error.status || error.status >= 500) throw createError({ statusCode:503, statusMessage:'auth_unavailable' })
  if (error.code === 'weak_password') throw createError({ statusCode:400, statusMessage:'weak_password' })
  if (error.code === 'same_password') throw createError({ statusCode:400, statusMessage:'same_password' })
  throw createError({ statusCode:400, statusMessage:fallback })
}

export async function adminIdentity(client: ReturnType<typeof adminClient>) {
  const { data: { user }, error } = await client.auth.getUser()
  if (error && (!error.status || error.status >= 500) && error.name !== 'AuthSessionMissingError') authError(error,'invalid_session')
  if (!user) return null
  const { data } = await client.auth.getClaims()
  const sessionId = data?.claims.session_id
  if (!sessionId || data?.claims.sub !== user.id) return null
  return { user, sessionId }
}

function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}

function decode(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')), char => char.charCodeAt(0))
}

function hex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2,'0')).join('')
}

function hmacKey(event: H3Event, purpose: 'flow' | 'recovery-email') {
  const secret = new TextEncoder().encode('yem-shop/auth/' + purpose + '/' + authConfig(event).supabaseSecretKey)
  return crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
}

export async function setAdminFlow(event: H3Event, client: ReturnType<typeof adminClient>, session: Session, type: Flow) {
  const { data } = await client.auth.getClaims(session.access_token)
  if (!data?.claims.session_id) throw createError({statusCode:400,statusMessage:'invalid_link'})
  const marker: Marker = {type,sessionId:data.claims.session_id,exp:Date.now() + 1000 * flowAge}
  const payload = encode(new TextEncoder().encode(JSON.stringify(marker)))
  const signature = await crypto.subtle.sign('HMAC',await hmacKey(event,'flow'),new TextEncoder().encode(payload))
  setCookie(event,flowCookie,payload + '.' + encode(new Uint8Array(signature)),{...cookies(event),maxAge:flowAge})
}

export async function adminFlow(event: H3Event, sessionId: string) {
  const [payload, signature] = (getCookie(event,flowCookie) ?? '').split('.')
  if (!payload || !signature || payload.length > 512 || signature.length !== 43) return null
  try {
    const valid = await crypto.subtle.verify('HMAC',await hmacKey(event,'flow'),decode(signature),new TextEncoder().encode(payload))
    if (!valid) return null
    const marker = JSON.parse(new TextDecoder().decode(decode(payload))) as Marker
    return marker.exp >= Date.now() && marker.sessionId === sessionId ? marker.type : null
  } catch { return null }
}

export function clearAdminSession(event: H3Event) {
  for (const name of Object.keys(parseCookies(event))) {
    if (name === sessionCookie || name.startsWith(sessionCookie + '.')) deleteCookie(event,name,cookies(event))
  }
}

export function clearAdminFlow(event: H3Event) {
  deleteCookie(event,flowCookie,cookies(event))
}

export function isAdminLink(type: unknown, hash: unknown): hash is string {
  return (type === 'invite' || type === 'recovery' || type === 'activation')
    && typeof hash === 'string' && /^[a-zA-Z0-9_-]{24,256}$/.test(hash)
}

export function setAdminLink(event: H3Event, type: string, hash: string) {
  setCookie(event,linkCookie, type + '.' + hash,{...cookies(event),maxAge:flowAge})
}

export function pendingAdminLink(event: H3Event) {
  const [type, hash] = (getCookie(event,linkCookie) ?? '').split('.')
  if (!isAdminLink(type,hash)) return null
  return {type:type as LinkType, hash}
}

export function clearAdminLink(event: H3Event) {
  deleteCookie(event,linkCookie,cookies(event))
}

export async function readAdminSession(event: H3Event): Promise<AdminSession> {
  setResponseHeader(event,'Cache-Control','private, no-store')
  const linkType = pendingAdminLink(event)?.type
  const pending = linkType === 'activation' ? 'invite' : linkType ?? null
  if (!getCookie(event,sessionCookie) && !getCookie(event,sessionCookie + '.0')) {
    return { authorized:false, flow:null, email:null, pending }
  }
  const identity = await adminIdentity(adminClient(event))
  if (!identity) return { authorized:false, flow:null, email:null, pending }
  const marker = await adminFlow(event,identity.sessionId)
  const access = marker ? await adminAccess(event,identity.user.id) : null
  const flow = (marker === 'invite' && access === 'pending') || (marker === 'recovery' && access === 'active') ? marker : null
  const authorized = marker !== 'recovery' && await hasAdminSession(event,identity.user.id,identity.sessionId)
  const name = identity.user.user_metadata.display_name
  const account = authorized ? {
    name: typeof name === 'string' ? name.trim().slice(0, 100) : '',
    email: identity.user.email ?? '',
    avatarVersion: await readAvatarVersion(privilegedClient(event), identity.user.id),
  } : undefined
  return { authorized, flow, email:flow === 'invite' ? identity.user.email ?? null : null, pending, account }
}

export function requireAdminOrigin(event: H3Event) {
  const trustedOrigin = adminOrigin(event)
  if (!trustedOrigin || getHeader(event, 'origin') !== trustedOrigin) {
    throw createError({ statusCode: 403, statusMessage: 'invalid_origin' })
  }
  return trustedOrigin
}

export function adminOrigin(event: H3Event) {
  const siteUrl = useRuntimeConfig(event).adminSiteUrl
  if (siteUrl) {
    try {
      const url = new URL(siteUrl)
      if (url.protocol === 'https:' || (import.meta.dev && url.protocol === 'http:')) return url.origin
    } catch { /* Invalid deployment configuration. */ }
  }
  return import.meta.dev ? getRequestURL(event).origin : ''
}
