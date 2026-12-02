import { defineEventHandler, getQuery, sendRedirect, setResponseHeaders } from 'h3'
import { clearAdminLink, isAdminLink, setAdminLink } from '../../utils/admin-auth'

export default defineEventHandler(event => {
  setResponseHeaders(event, { 'Cache-Control':'private, no-store', 'Referrer-Policy':'no-referrer', 'X-Robots-Tag':'noindex, nofollow' })
  const { token_hash: hash, type } = getQuery(event)
  clearAdminLink(event)
  if (!isAdminLink(type,hash)) {
    return sendRedirect(event, type === 'recovery' ? '/admin/nouveau-mot-de-passe' : '/admin/inscription?lien=invalide',303)
  }
  setAdminLink(event,String(type),hash)
  return sendRedirect(event,'/admin/verification',303)
})
