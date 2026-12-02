export default defineNuxtRouteMiddleware(async () => {
  const account = useState<import('~~/shared/admin-validation').AdminSession['account']>('workspace-account')
  try {
    const session = await useAdminSession()()
    if (session.authorized) {
      account.value = session.account
      return
    }
  } catch { /* Fail closed if the session service cannot verify access. */ }
  account.value = undefined
  return navigateTo('/admin/connexion', {replace:true})
})
