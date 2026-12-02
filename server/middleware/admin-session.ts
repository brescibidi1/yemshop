import { defineEventHandler, getRequestURL } from 'h3'
import { readAdminSession } from '../utils/admin-auth'

export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname
  if (path === '/admin' || path.startsWith('/admin/')) {
    event.context.readAdminSession = () => readAdminSession(event)
  }
})
