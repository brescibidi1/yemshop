import type { H3Event } from 'h3'

export function newsletterConnection(event: H3Event) {
  const { supabaseUrl, supabaseSecretKey } = useRuntimeConfig(event)
  const apiKey = supabaseSecretKey.trim()
  if (!apiKey.startsWith('sb_secret_')) return null

  try {
    const base = new URL(supabaseUrl)
    const localHttp = base.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)
    if ((base.protocol !== 'https:' && !localHttp) || base.username || base.password) return null
    return { url: new URL('/rest/v1/newsletter_subscriptions', base), apiKey }
  } catch {
    return null
  }
}
