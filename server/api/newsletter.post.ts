export default defineEventHandler(async event => {
  const connection = newsletterConnection(event)
  if (!connection) throw createError({ statusCode: 503, statusMessage: 'Newsletter unavailable' })
  if (getHeader(event, 'sec-fetch-site') === 'cross-site') {
    throw createError({ statusCode: 403, statusMessage: 'Cross-site request rejected' })
  }
  const body = await readBody<{ email?: unknown } | null>(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid email' })
  }

  try {
    await $fetch(connection.url.href, {
      method: 'POST',
      headers: { apikey: connection.apiKey, Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: { email },
      timeout: 5000,
      retry: 0,
      redirect: 'error',
    })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'Subscription could not be saved' })
  }

  return sendNoContent(event, 204)
})
