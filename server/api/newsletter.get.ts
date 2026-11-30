export default defineEventHandler(event => ({ enabled: Boolean(newsletterConnection(event)) }))
