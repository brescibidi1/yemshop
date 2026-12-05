import { useWorkspaceAccount } from '~/composables/useWorkspaceAccount'

export default defineNuxtRouteMiddleware(async () => {
  const { account, clearAccount } = useWorkspaceAccount()
  try {
    const session = await useAdminSession()()
    if (session.authorized) {
      account.value = session.account
      return
    }
  } catch { /* Fail closed if the session service cannot verify access. */ }
  clearAccount()
  return navigateTo('/admin/connexion', {replace:true})
})
