<script setup lang="ts">
import type { gsap } from 'gsap'
import { useWorkspaceAccount } from '~/composables/useWorkspaceAccount'
import { ADMIN_NAME_MAX, ADMIN_PASSWORD_MIN, normalizeAdminName } from '~~/shared/admin-validation'

definePageMeta({ layout: 'workspace', middleware: 'admin' })

type View = 'profile' | 'avatar' | 'password' | 'sessions' | 'remove' | 'logout'
type PasswordField = 'current' | 'password' | 'confirmation'
const { t, te } = useI18n()
const { account, clearAccount, logout, signingOut, logoutError } = useWorkspaceAccount()
const accountNotice = useState<'passwordChanged' | 'passwordChangedPartial' | undefined>('admin-account-notice')
const getSession = useAdminSession()
const { $gsap } = useNuxtApp()
const root = useTemplateRef('root')
const fileInput = useTemplateRef('fileInput')
const feedback = useTemplateRef('feedback')
const avatarPreview = useTemplateRef('avatarPreview')
const editor = ref(false)
const anchor = shallowRef<HTMLElement | null>(null)
const view = ref<View>('profile')
const loading = ref(false)
const pending = ref(false)
const failure = ref('')
const notice = ref('')
const discard = ref<'editor' | 'photo'>()
const name = ref('')
const nameError = ref('')
const passwordErrors = ref<Partial<Record<PasswordField, string>>>({})
const passwords = reactive({ current: '', password: '', confirmation: '' })
const file = shallowRef<File>()
const preview = ref('')
const layerId = useId()
const formId = useId()
const passwordHint = useId()
const busy = computed(() => pending.value || signingOut.value)
const isForm = computed(() => view.value === 'profile' || view.value === 'password')
const title = computed(() => t('adminAccount.editor.' + view.value))
const dirty = computed(() => name.value !== (account.value?.name ?? '') || Boolean(file.value)
  || Object.values(passwords).some(Boolean))
const profileName = computed(() => account.value?.name || t('adminAccount.unnamed'))
let motion: gsap.Context | undefined

useSeoMeta({ title: () => t('adminAccount.title'), robots: 'noindex, nofollow' })

function resetPassword() {
  passwords.current = passwords.password = passwords.confirmation = ''
  passwordErrors.value = {}
}

function clearFile() {
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = ''
  file.value = undefined
}

function clearDraft() {
  clearFile()
  resetPassword()
  name.value = account.value?.name ?? ''
  nameError.value = failure.value = ''
  discard.value = undefined
}

function open(next: View, event: MouseEvent) {
  clearDraft()
  logoutError.value = false
  view.value = next
  anchor.value = event.currentTarget as HTMLElement
  editor.value = true
}

function promptDiscard(scope: 'editor' | 'photo') {
  discard.value = scope
  void nextTick(() => document.getElementById(formId + '-discard')?.focus())
}

function keepEditing() {
  discard.value = undefined
  void nextTick(() => document.getElementById(formId)?.querySelector<HTMLElement>('button, input:not([tabindex="-1"])')?.focus())
}

function beforeClose() {
  if (busy.value) return false
  if (discard.value) {
    keepEditing()
    return false
  }
  if (!dirty.value) return true
  promptDiscard('editor')
  return false
}

function discardChanges() {
  if (discard.value === 'photo') returnToProfile()
  else editor.value = false
}

function close() {
  if (beforeClose()) editor.value = false
}

function changeView(next: View) {
  failure.value = ''
  discard.value = undefined
  view.value = next
  void nextTick(() => document.getElementById(formId + '-context')?.focus({ preventScroll: true }))
}

function backToProfile() {
  if (file.value) promptDiscard('photo')
  else returnToProfile()
}

function returnToProfile() {
  clearFile()
  changeView('profile')
}

watch(editor, openNow => {
  if (openNow) return
  clearDraft()
  const trigger = anchor.value
  void nextTick(() => trigger?.focus({ preventScroll: true }))
}, { flush: 'post' })

onBeforeRouteLeave(() => {
  if (!account.value) return
  if (busy.value) return false
  if (!editor.value || !dirty.value) return
  beforeClose()
  return false
})

async function reload() {
  if (loading.value) return
  loading.value = true
  try {
    const session = await getSession()
    if (session.authorized) account.value = session.account
    else {
      clearAccount()
      await navigateTo('/admin/connexion', { replace: true })
    }
  } catch { /* The retry surface stays visible. */ }
  finally { loading.value = false }
}

function message(cause: unknown, fallback: string) {
  const error = cause as { statusCode?: number; statusMessage?: string; data?: { statusMessage?: string } }
  const code = error.data?.statusMessage ?? error.statusMessage ?? ''
  const key = 'adminAccount.errors.' + code
  if (error.statusCode === 429) return 'admin.errors.rate_limit'
  if (te(key)) return key
  return fallback
}

function showSaved(key: string) {
  notice.value = key
  failure.value = ''
}

async function saveName() {
  const cleanName = normalizeAdminName(name.value)
  if (!cleanName) {
    nameError.value = 'admin.errors.invalid_name'
    void nextTick(() => document.getElementById(formId)?.querySelector<HTMLInputElement>('input')?.focus())
    return
  }
  pending.value = true
  try {
    const result = await $fetch<{ name: string }>('/api/admin/account/profile', { method: 'PATCH', body: { name: cleanName } })
    if (account.value) account.value = { ...account.value, name: result.name }
    name.value = result.name
    showSaved('adminAccount.profileSaved')
    editor.value = false
  } catch (cause) { failure.value = message(cause, 'adminAccount.errors.profile_failed') }
  finally { pending.value = false }
}

function selectAvatar(event: Event) {
  const element = event.target as HTMLInputElement
  const selected = element.files?.[0]
  element.value = ''
  if (!selected) return
  failure.value = ''
  if (selected.size > 4 * 1024 * 1024) {
    failure.value = 'adminAccount.errors.imageTooLarge'
    return
  }
  clearFile()
  file.value = selected
  preview.value = URL.createObjectURL(selected)
}

async function saveAvatar(remove = false) {
  if (!remove && !file.value) return
  pending.value = true
  failure.value = ''
  try {
    const result = remove
      ? await $fetch<{ avatarVersion: null }>('/api/admin/account/avatar', { method: 'DELETE' })
      : await $fetch<{ avatarVersion: string }>('/api/admin/account/avatar', { method: 'PUT', body: file.value })
    if (account.value) account.value = { ...account.value, avatarVersion: result.avatarVersion }
    clearFile()
    showSaved(remove ? 'adminAccount.avatarRemoved' : 'adminAccount.avatarSaved')
    changeView('profile')
  } catch (cause) { failure.value = message(cause, 'adminAccount.errors.avatar_save_failed') }
  finally { pending.value = false }
}

async function changePassword() {
  const errors: Partial<Record<PasswordField, string>> = {}
  if (!passwords.current) errors.current = 'adminAccount.errors.requiredCurrent'
  if (passwords.password.length < ADMIN_PASSWORD_MIN || passwords.password.length > 128) errors.password = 'admin.errors.weak_password'
  else if (passwords.password === passwords.current) errors.password = 'admin.errors.same_password'
  if (!passwords.confirmation || passwords.confirmation !== passwords.password) errors.confirmation = 'admin.errors.password_mismatch'
  passwordErrors.value = errors
  const first = Object.keys(errors)[0]
  if (first) {
    void nextTick(() => document.getElementById(formId)?.querySelector<HTMLInputElement>('input[name=' + first + ']')?.focus())
    return
  }
  pending.value = true
  try {
    const result = await $fetch<{ sessionsRevoked: boolean }>('/api/admin/account/password', { method: 'POST', body: { ...passwords } })
    resetPassword()
    editor.value = false
    clearAccount()
    accountNotice.value = result.sessionsRevoked ? 'passwordChanged' : 'passwordChangedPartial'
    pending.value = false
    await navigateTo('/admin/connexion', { replace: true })
  } catch (cause) {
    resetPassword()
    failure.value = message(cause, 'adminAccount.errors.password_failed')
    if (failure.value === 'adminAccount.errors.invalid_current_password') {
      passwordErrors.value = { current: failure.value }
      failure.value = ''
      pending.value = false
      void nextTick(() => document.getElementById(formId)?.querySelector<HTMLInputElement>('input[name=current]')?.focus())
    }
  } finally { pending.value = false }
}

async function revokeSessions() {
  pending.value = true
  try {
    await $fetch('/api/admin/account/sessions', { method: 'POST', body: {} })
    showSaved('adminAccount.sessionsRevoked')
    editor.value = false
  } catch (cause) { failure.value = message(cause, 'adminAccount.errors.sessions_failed') }
  finally { pending.value = false }
}

async function confirmLogout() {
  await logout()
  if (logoutError.value) failure.value = 'adminAccount.errors.logout_failed'
}

function submit() {
  if (busy.value) return
  failure.value = ''
  if (view.value === 'profile') return saveName()
  if (view.value === 'password') return changePassword()
  if (view.value === 'avatar') return saveAvatar()
  if (view.value === 'remove') return saveAvatar(true)
  if (view.value === 'sessions') return revokeSessions()
  return confirmLogout()
}

function reveal(target?: HTMLElement | null) {
  if (target && motion && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    motion.add(() => $gsap.from(target, { y: 5, opacity: .65, duration: .21, overwrite: true, clearProps: 'opacity,transform' }))
  }
}
onMounted(() => {
  if (!$gsap || !root.value) return
  motion = $gsap.context(() => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $gsap.from('[data-account-enter]', { y: 7, opacity: .65, duration: .24, stagger: .045, clearProps: 'opacity,transform' })
    }
  }, root.value)
})
watch(notice, () => reveal(feedback.value), { flush: 'post' })
watch(preview, () => reveal(avatarPreview.value), { flush: 'post' })
onUnmounted(() => { clearFile(); resetPassword(); motion?.revert() })
</script>

<template>
  <div ref="root" class="settings-workspace account-workspace">
    <header class="settings-heading">
      <h1>{{ t('adminAccount.title') }}</h1>
      <p>{{ t('adminAccount.intro') }}</p>
    </header>

    <p v-if="notice" ref="feedback" class="settings-feedback" role="status">
      <Icon name="solar:check-circle-bold-duotone" mode="svg" aria-hidden="true" />{{ t(notice) }}
    </p>

    <div v-if="!account" class="settings-empty" :role="loading ? 'status' : 'alert'">
      <Icon name="solar:user-circle-linear" mode="svg" aria-hidden="true" />
      <p>{{ t(loading ? 'adminAccount.loading' : 'adminAccount.errors.unavailable') }}</p>
      <button v-if="!loading" class="settings-button" type="button" @click="reload">{{ t('admin.retry') }}</button>
    </div>

    <template v-else>
      <section class="account-profile" :aria-label="t('adminAccount.profile')" data-account-enter>
        <AdminAccountAvatar class="account-portrait" :account="account" />
        <div class="account-identity">
          <span class="account-role">{{ t('workspace.adminRole') }}</span>
          <h2>{{ profileName }}</h2>
          <p v-if="account.email">{{ account.email }}</p>
        </div>
        <button class="settings-button account-profile-action" type="button" aria-haspopup="dialog" :aria-controls="layerId" @click="open('profile', $event)">
          <Icon name="solar:pen-linear" mode="svg" aria-hidden="true" />{{ t('adminAccount.editor.profile') }}
        </button>
      </section>

      <div class="account-groups" data-account-enter>
        <AdminSettingsGroup :title="t('adminAccount.personal')" icon="solar:user-id-bold-duotone">
          <AdminSettingsRow :label="t('admin.name')" :description="profileName" :controls="layerId" editing @edit="open('profile', $event)" />
          <AdminSettingsRow :label="t('admin.email')" :description="account.email || t('adminAccount.notProvided')" />
          <p class="account-group-note">{{ t('adminAccount.privateEmail') }}</p>
        </AdminSettingsGroup>
        <AdminSettingsGroup :title="t('adminAccount.security')" icon="solar:shield-keyhole-bold-duotone">
          <AdminSettingsRow :label="t('admin.password')" :description="t('adminAccount.passwordSummary')" editing :controls="layerId" @edit="open('password', $event)" />
          <AdminSettingsRow :label="t('adminAccount.otherSessions')" :description="t('adminAccount.sessionSummary')" editing :controls="layerId" @edit="open('sessions', $event)" />
          <p class="account-group-note"><Icon name="solar:monitor-linear" mode="svg" aria-hidden="true" />{{ t('adminAccount.currentSession') }}</p>
        </AdminSettingsGroup>
      </div>

      <section class="account-logout" :aria-label="t('adminAccount.logoutTitle')" data-account-enter>
        <Icon name="solar:logout-2-linear" mode="svg" aria-hidden="true" />
        <div><h2>{{ t('adminAccount.logoutTitle') }}</h2><p>{{ t('adminAccount.logoutSummary') }}</p></div>
        <button class="settings-button account-danger" type="button" :disabled="signingOut" aria-haspopup="dialog" :aria-controls="layerId" @click="open('logout', $event)">
          {{ t(signingOut ? 'adminAccount.ending' : 'admin.logout') }}
        </button>
      </section>
    </template>

    <AdminWorkspaceLayer v-model="editor" v-model:anchor="anchor" :title="title" :label="layerId"
      :desktop="false" :above="false" :before-close="beforeClose" :data-account-editor="view"
      variant="filters" appearance="shell" class="settings-layer account-layer">
      <div v-if="discard" :id="formId + '-discard'" tabindex="-1" class="account-confirm" role="alert">
        <p>{{ t(discard === 'photo' ? 'adminAccount.discardPhoto' : 'adminAccount.discardPrompt') }}</p>
        <div class="settings-editor-actions">
          <button class="settings-button" type="button" @click="keepEditing">{{ t('adminAccount.keepEditing') }}</button>
          <button class="settings-button account-danger" type="button" @click="discardChanges">{{ t('adminAccount.discard') }}</button>
        </div>
      </div>

      <form v-show="!discard" :id="formId" class="account-form" novalidate :aria-busy="busy" @submit.prevent="submit">
        <fieldset :disabled="busy">
          <template v-if="view === 'profile'">
            <div class="account-photo-row">
              <AdminAccountAvatar class="account-photo" :account="account" />
              <div><strong>{{ t('adminAccount.photo') }}</strong><p>{{ t('adminAccount.photoHelp') }}</p></div>
              <button :id="formId + '-context'" type="button" class="settings-button" @click="changeView('avatar')">{{ t(account?.avatarVersion ? 'adminAccount.changePhoto' : 'adminAccount.addPhoto') }}</button>
            </div>
            <AdminAccessField v-model="name" name="name" autocomplete="name" icon="solar:user-linear"
              :label="t('admin.name')" :error="nameError ? t(nameError) : ''" :maxlength="ADMIN_NAME_MAX" @input="nameError = ''" />
          </template>

          <template v-else-if="view === 'avatar'">
            <div class="account-file-preview" ref="avatarPreview">
              <AdminAccountAvatar class="account-portrait" :account="account" :preview="preview" />
              <p>{{ t(preview ? 'adminAccount.previewPhoto' : 'adminAccount.photoFormat') }}</p>
            </div>
            <input ref="fileInput" hidden type="file" accept="image/jpeg,image/png,image/webp" @change="selectAvatar">
            <button :id="formId + '-context'" class="account-upload settings-button" type="button" @click="fileInput?.click()">
              <Icon name="solar:gallery-linear" mode="svg" aria-hidden="true" />{{ t('adminAccount.choosePhoto') }}
            </button>
            <button v-if="account?.avatarVersion && !preview" class="settings-button account-danger" type="button" @click="changeView('remove')">
              <Icon name="solar:trash-bin-trash-linear" mode="svg" aria-hidden="true" />{{ t('adminAccount.editor.remove') }}
            </button>
          </template>

          <template v-else-if="view === 'password'">
            <p>{{ t('adminAccount.passwordHelp') }}</p>
            <input class="sr-only" name="email" :value="account?.email" autocomplete="username" tabindex="-1" readonly>
            <AdminAccessField v-for="field in (['current', 'password', 'confirmation'] as const)" :key="field" v-model="passwords[field]" :name="field"
              type="password" :autocomplete="field === 'current' ? 'current-password' : 'new-password'" icon="solar:lock-keyhole-linear"
              :label="t('adminAccount.fields.' + field)" :error="passwordErrors[field] ? t(passwordErrors[field]!) : ''"
              :hint-id="field === 'password' ? passwordHint : undefined" @input="delete passwordErrors[field]">
              <template v-if="field === 'password'" #hint>
                <p :id="passwordHint" class="account-field-hint">{{ t('adminAccount.passwordLength', { min: ADMIN_PASSWORD_MIN }) }}</p>
              </template>
            </AdminAccessField>
          </template>

          <p v-else :id="formId + '-context'" tabindex="-1">{{ t('adminAccount.confirm.' + view) }}</p>
        </fieldset>
        <p v-if="failure" class="settings-editor-error" role="alert">{{ t(failure) }}</p>
      </form>

      <template #footer>
        <div v-if="!discard" class="settings-editor-actions">
          <button class="settings-button" type="button" :disabled="busy" @click="view === 'avatar' || view === 'remove' ? backToProfile() : close()">
            {{ t(view === 'avatar' || view === 'remove' ? 'adminAccount.backToProfile' : 'storeSettings.cancel') }}
          </button>
          <button v-if="isForm || view !== 'avatar' || file" class="settings-button" :class="view === 'logout' || view === 'remove' ? 'account-danger' : 'settings-primary'"
            type="submit" :form="formId" :disabled="busy || (view === 'profile' && !dirty)">
            {{ t((busy ? 'adminAccount.pending.' : 'adminAccount.action.') + view) }}
          </button>
        </div>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-settings.css"></style>
<style src="~/assets/css/admin-account.css"></style>
