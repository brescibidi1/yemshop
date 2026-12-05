import type { AdminAccount } from '~~/shared/admin-validation'

export function useWorkspaceAccount() {
  const account = useState<AdminAccount | undefined>('workspace-account')
  const signingOut = useState('workspace-signing-out', () => false)
  const logoutError = useState('workspace-logout-error', () => false)

  function clearAccount() {
    account.value = undefined
    logoutError.value = false
    clearNuxtData(key => key.startsWith('admin-') || key.startsWith('workspace-'))
  }

  async function logout() {
    if (signingOut.value) return
    signingOut.value = true
    logoutError.value = false
    try {
      await $fetch('/api/admin/auth/logout', { method: 'POST', body: {} })
      clearAccount()
      await navigateTo('/admin/connexion', { replace: true })
    } catch {
      logoutError.value = true
    } finally {
      signingOut.value = false
    }
  }

  return { account, clearAccount, logout, signingOut, logoutError }
}
