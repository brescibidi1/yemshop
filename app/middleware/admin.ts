export default defineNuxtRouteMiddleware(async () => {
  try {
    const session = await useAdminSession()()
    if (session.authorized) return
  } catch { /* Fail closed if the session service cannot verify access. */ }
  return navigateTo('/admin/connexion', {replace:true})
})
