import { defineEventHandler, getRequestURL } from 'h3'
import { readAdminSession } from '../utils/admin-auth'
import { readWorkspaceDashboard } from '../utils/admin-dashboard'

export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname
  if (path === '/admin') event.context.readWorkspaceDashboard = () => readWorkspaceDashboard(event)
  if (path === '/admin' || path.startsWith('/admin/')) {
    event.context.readAdminSession = () => readAdminSession(event)
  }
})
