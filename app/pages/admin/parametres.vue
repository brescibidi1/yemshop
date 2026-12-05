<script setup lang="ts">
import type { gsap } from 'gsap'
import {
  formattedStorePhone, normalizeSocial, normalizeStorePhone, orderRequirements, ordersAccepted, receptionModes,
  validContactEmail, type SettingsGroup, type StoreSettings,
} from '~~/shared/store-settings'

definePageMeta({ layout: 'workspace', middleware: 'admin' })

type EditorGroup = Exclude<SettingsGroup, 'orders'>
type Draft = { name: string; email: string; number: string; instagram: string; snapchat: string; enabled: boolean; information: string }
type EditorState = { values: Draft; initial: string; version: string }
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('settings')
const feedback = useTemplateRef<HTMLElement>('feedback')
const { data, status, refresh } = useFetch<{ settings: StoreSettings | null }>('/api/admin/settings', {
  key: 'admin-store-settings', server: false, deep: false,
})
const settings = computed(() => data.value?.settings)
const requirements = computed(() => settings.value && orderRequirements(settings.value))
const accepting = computed(() => settings.value ? ordersAccepted(settings.value) : false)
const readyToAccept = computed(() => requirements.value && !requirements.value.whatsapp && !requirements.value.reception)
const draftCache = reactive<Partial<Record<EditorGroup, EditorState>>>({})
const group = ref<EditorGroup>('whatsapp')
const draft = computed(() => draftCache[group.value])
const editor = ref(false)
const preview = ref(false)
const anchor = shallowRef<HTMLElement | null>(null)
const previewAnchor = shallowRef<HTMLElement | null>(null)
const compactEditor = ref(false)
const editorId = useId()
const formId = useId()
const previewId = useId()
const saving = ref<SettingsGroup | 'initialize'>()
const failure = ref('')
const needsReload = ref(false)
const notice = ref('')
const globalError = ref(false)
const fieldErrors = ref<Partial<Record<keyof Draft, string>>>({})
const instagram = computed(() => normalizeSocial('instagram', settings.value?.instagram_username ?? ''))
const snapchat = computed(() => normalizeSocial('snapchat', settings.value?.snapchat_username ?? ''))
const socialCount = computed(() => Number(Boolean(instagram.value)) + Number(Boolean(snapchat.value)))
function socialDescription(handle: string, saved?: string | null) {
  return handle ? '@' + handle : t(saved ? 'storeSettings.profileToFix' : 'storeSettings.notSet')
}
const previewReception = computed(() => settings.value?.delivery_enabled || !settings.value?.pickup_enabled ? 'delivery' : 'pickup')
let motion: gsap.Context | undefined
let entered = false

useSeoMeta({ title: () => t('storeSettings.title'), robots: 'noindex, nofollow' })

function initializeDraft(selected: EditorGroup, store: StoreSettings) {
  const values: Draft = {
    name: store.store_name, email: store.contact_email ?? '', number: formattedStorePhone(store.whatsapp_number ?? '').slice(5),
    instagram: store.instagram_username ?? '', snapchat: store.snapchat_username ?? '',
    enabled: selected === 'delivery' ? store.delivery_enabled : store.pickup_enabled,
    information: (selected === 'returns' ? store.returns_information : selected === 'delivery' ? store.delivery_information : store.pickup_information) ?? '',
  }
  draftCache[selected] = { values, initial: JSON.stringify(values), version: store.updated_at }
}
function open(selected: EditorGroup, event: MouseEvent) {
  if (!settings.value || saving.value) return
  const existing = draftCache[selected]
  if (!existing || existing.initial === JSON.stringify(existing.values)) initializeDraft(selected, settings.value)
  group.value = selected
  fieldErrors.value = {}
  needsReload.value = false
  failure.value = ''
  anchor.value = event.currentTarget as HTMLElement
  compactEditor.value = ['identity', 'whatsapp', 'social'].includes(selected) && matchMedia('(min-width: 901px)').matches
  editor.value = true
}
function cancel() {
  if (saving.value) return
  delete draftCache[group.value]
  editor.value = false
}
function openPreview(event: MouseEvent) {
  previewAnchor.value = event.currentTarget as HTMLElement
  preview.value = true
}
function valuesFor(selected: EditorGroup, values: Draft) {
  switch (selected) {
    case 'identity': return { name: values.name, email: values.email }
    case 'whatsapp': return { number: values.number }
    case 'social': return { instagram: values.instagram, snapchat: values.snapchat }
    case 'returns': return { information: values.information }
    default: return { enabled: values.enabled, information: values.information }
  }
}
function validate(values: Draft) {
  const errors: Partial<Record<keyof Draft, string>> = {}
  if (group.value === 'identity') {
    if (!values.name.trim()) errors.name = t('storeSettings.invalidName')
    if (values.email.trim() && !validContactEmail(values.email.trim())) errors.email = t('storeSettings.invalidEmail')
  }
  if (group.value === 'whatsapp' && values.number.trim() && !normalizeStorePhone(values.number)) errors.number = t('storeSettings.invalidNumber')
  if (group.value === 'social') {
    for (const platform of ['instagram', 'snapchat'] as const) {
      if (values[platform].trim() && !normalizeSocial(platform, values[platform])) errors[platform] = t('storeSettings.invalidProfile')
    }
  }
  fieldErrors.value = errors
  if (Object.keys(errors).length) {
    void nextTick(() => document.getElementById(formId)?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus())
    return false
  }
  return true
}
function errorKey(cause: unknown) {
  const response = cause as { statusCode?: number; statusMessage?: string; data?: { statusMessage?: string } }
  if (response.statusCode === 409) return 'storeSettings.conflict'
  const message = response.data?.statusMessage ?? response.statusMessage
  if (message === 'settings_requires_whatsapp') return 'storeSettings.requireWhatsapp'
  if (message === 'settings_requires_reception') return 'storeSettings.requireReception'
  return response.statusCode === 400 ? 'storeSettings.invalid' : 'storeSettings.failed'
}
async function send(action: SettingsGroup | 'initialize', payload: object) {
  const result = await $fetch<{ settings: StoreSettings | null }>('/api/admin/settings', {
    method: 'PATCH', body: { group: action, ...payload },
  })
  data.value = result
  clearNuxtData('workspace-dashboard')
  void refreshNuxtData('public-store-settings')
  return result
}
async function save() {
  const edit = draft.value
  if (saving.value || !edit || needsReload.value || !validate(edit.values)) return
  const selected = group.value
  saving.value = selected
  failure.value = ''
  try {
    await send(selected, { version: edit.version, values: valuesFor(selected, edit.values) })
    delete draftCache[selected]
    editor.value = false
    globalError.value = false
    notice.value = 'storeSettings.saved'
  } catch (cause) {
    failure.value = errorKey(cause)
    needsReload.value = failure.value === 'storeSettings.conflict'
  } finally { saving.value = undefined }
}
async function reloadDraft() {
  const edit = draft.value
  if (!edit || saving.value) return
  saving.value = group.value
  try {
    await refresh()
    if (settings.value && status.value === 'success') {
      edit.version = settings.value.updated_at
      needsReload.value = false
      failure.value = 'storeSettings.reviewDraft'
    } else failure.value = 'storeSettings.loadFailed'
  } finally { saving.value = undefined }
}
async function changeOrders(enabled: boolean) {
  if (!settings.value || saving.value || (enabled && !readyToAccept.value)) return
  saving.value = 'orders'
  notice.value = ''
  try {
    await send('orders', { version: settings.value.updated_at, values: { enabled } })
    globalError.value = false
    notice.value = enabled ? 'storeSettings.enabled' : 'storeSettings.paused'
  } catch (cause) {
    globalError.value = true
    notice.value = errorKey(cause)
    if (notice.value === 'storeSettings.conflict') await refresh()
  } finally { saving.value = undefined }
}
async function initialize() {
  if (saving.value) return
  saving.value = 'initialize'
  notice.value = ''
  try {
    await send('initialize', {})
    globalError.value = false
    notice.value = 'storeSettings.initialized'
  } catch (cause) {
    globalError.value = true
    notice.value = errorKey(cause)
  } finally { saving.value = undefined }
}

onMounted(() => { if ($gsap && root.value) motion = $gsap.context(() => {}, root.value) })
watch(settings, value => {
  if (entered || !value || !motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  entered = true
  const cards = root.value?.querySelectorAll('.settings-group')
  if (cards?.length) motion.add(() => $gsap.from(cards, { y: 7, opacity: .55, duration: .23, stagger: .035, clearProps: 'opacity,transform' }))
}, { flush: 'post' })
watch(notice, () => {
  if (feedback.value && motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    motion.add(() => $gsap.from(feedback.value, { y: 4, opacity: .55, duration: .21, clearProps: 'opacity,transform' }))
  }
}, { flush: 'post' })
onUnmounted(() => motion?.revert())
</script>

<template>
  <div ref="settings" class="settings-workspace street-objects">
    <header class="settings-heading">
      <h1>{{ t('storeSettings.title') }}</h1>
      <p>{{ t('storeSettings.intro') }}</p>
    </header>
    <p v-if="notice" ref="feedback" class="settings-feedback" :data-error="globalError || undefined" :role="globalError ? 'alert' : 'status'">
      <Icon :name="globalError ? 'solar:danger-circle-bold-duotone' : 'solar:check-circle-bold-duotone'" mode="svg" aria-hidden="true" />{{ t(notice) }}
    </p>
    <div v-if="!data && (status === 'pending' || status === 'idle')" class="settings-empty" role="status">
      <Icon name="solar:settings-linear" mode="svg" aria-hidden="true" /><p>{{ t('storeSettings.loading') }}</p>
    </div>
    <div v-else-if="!data && status === 'error'" class="settings-empty" role="alert">
      <Icon name="solar:danger-circle-bold-duotone" mode="svg" aria-hidden="true" /><p>{{ t('storeSettings.loadFailed') }}</p>
      <button class="settings-button" type="button" @click="refresh()">{{ t('studio.retry') }}</button>
    </div>
    <div v-else-if="!settings" class="settings-empty">
      <Icon name="solar:shop-linear" mode="svg" aria-hidden="true" /><h2>{{ t('storeSettings.notInitializedShort') }}</h2>
      <p>{{ t('storeSettings.notInitialized') }}</p>
      <button class="settings-button settings-primary" type="button" :disabled="Boolean(saving)" @click="initialize">{{ t(saving ? 'storeSettings.saving' : 'storeSettings.initialize') }}</button>
    </div>
    <div v-else class="settings-board">
      <AdminSettingsGroup class="settings-orders" :title="t('storeSettings.orders')" icon="shop-brand:whatsapp">
        <template #status>
          <AdminSettingsStatus :tone="accepting ? 'positive' : settings.ordering_enabled ? 'attention' : 'neutral'">
            {{ t(accepting ? 'storeSettings.activeLabel' : 'storeSettings.pausedLabel') }}
          </AdminSettingsStatus>
        </template>
        <div class="settings-endpoint">
          <div><span>{{ t('storeSettings.receiver') }}</span>
            <strong>{{ formattedStorePhone(settings.whatsapp_number ?? '') || t('storeSettings.missingNumber') }}</strong>
          </div>
          <button class="settings-button settings-edit-number" type="button" :disabled="Boolean(saving)" :aria-controls="editorId" aria-haspopup="dialog" @click="open('whatsapp', $event)">{{ t(settings.whatsapp_number ? 'storeSettings.edit' : 'storeSettings.addNumber') }}</button>
        </div>
        <AdminSettingsSwitch :label="t('storeSettings.acceptOrders')" :hint="t('storeSettings.acceptHelp')"
          :enabled="accepting" :disabled="Boolean(saving) || (!readyToAccept && !accepting)" :pending="saving === 'orders'" @change="changeOrders" />
        <ul v-if="requirements?.whatsapp || requirements?.reception" class="settings-prerequisites">
          <li v-if="requirements.whatsapp">{{ t('storeSettings.requireWhatsapp') }}</li>
          <li v-if="requirements.reception">{{ t('storeSettings.requireReception') }}</li>
        </ul>
        <div class="settings-preview-link">
          <button type="button" class="settings-button" aria-haspopup="dialog" :aria-controls="previewId" @click="openPreview">
            <Icon name="solar:letter-linear" mode="svg" aria-hidden="true" />{{ t('storeSettings.preview') }}
          </button>
        </div>
      </AdminSettingsGroup>

      <div class="settings-side">
        <AdminSettingsGroup :title="t('storeSettings.identity')" icon="solar:shop-linear">
          <AdminSettingsRow :label="settings.store_name" :description="settings.contact_email || t('storeSettings.noEmail')" editing
            :controls="editorId" :disabled="Boolean(saving)" @edit="open('identity', $event)" />
        </AdminSettingsGroup>

        <AdminSettingsGroup :title="t('storeSettings.social')" icon="solar:share-linear">
          <template #status><AdminSettingsStatus :tone="socialCount ? 'positive' : 'neutral'">{{ t(socialCount ? 'workspace.socialCount' : 'storeSettings.optional', socialCount) }}</AdminSettingsStatus></template>
          <AdminSettingsRow label="Instagram" icon="shop-brand:instagram" :description="socialDescription(instagram, settings.instagram_username)"
            editing :controls="editorId" :disabled="Boolean(saving)" @edit="open('social', $event)" />
          <AdminSettingsRow label="Snapchat" icon="shop-brand:snapchat" :description="socialDescription(snapchat, settings.snapchat_username)"
            editing :controls="editorId" :disabled="Boolean(saving)" @edit="open('social', $event)" />
        </AdminSettingsGroup>
      </div>

      <div class="settings-fulfillment">
        <AdminSettingsGroup v-for="mode in receptionModes" :key="mode" :title="t('storeSettings.' + mode)"
          :icon="mode === 'delivery' ? 'solar:delivery-linear' : 'solar:shop-linear'">
          <template #status><AdminSettingsStatus :tone="settings[mode + '_enabled'] ? 'positive' : 'neutral'">
            {{ t(settings[mode + '_enabled'] ? 'storeSettings.serviceOn' : 'storeSettings.serviceOff') }}
          </AdminSettingsStatus></template>
          <AdminSettingsRow :label="t('storeSettings.service.' + mode + '.row')" :description="settings[mode + '_enabled'] && settings[mode + '_information']?.trim()
              ? settings[mode + '_information']! : t('storeSettings.service.' + mode + (settings[mode + '_enabled'] ? '.missing' : '.disabled'))"
            editing :controls="editorId" :disabled="Boolean(saving)" @edit="open(mode, $event)" />
        </AdminSettingsGroup>
      </div>

      <AdminSettingsGroup class="settings-returns" :title="t('assistance.returns.title')" icon="solar:document-text-linear">
        <AdminSettingsRow :label="t('assistance.returns.settingsLabel')"
          :description="settings.returns_information ? t('assistance.returns.settingsPublished') : t('assistance.returns.settingsEmpty')"
          editing :controls="editorId" :disabled="Boolean(saving)" @edit="open('returns', $event)" />
      </AdminSettingsGroup>
    </div>

    <AdminWorkspaceLayer v-model="editor" v-model:anchor="anchor" :label="editorId" :desktop="compactEditor" :above="false" :role="compactEditor ? 'dialog' : undefined"
      appearance="shell" variant="filters" :title="group === 'returns' ? t('assistance.returns.title') : t('storeSettings.editor.' + group)" class="workspace-shell-layer settings-layer">
      <form v-if="draft" :id="formId" novalidate @submit.prevent="save">
        <AdminSettingsEditor v-model="draft.values" :group="group" :disabled="Boolean(saving)" :errors="fieldErrors" />
        <div v-if="failure" class="settings-editor-error" :role="failure === 'storeSettings.reviewDraft' ? 'status' : 'alert'">
          <span>{{ t(failure) }}</span>
          <button v-if="needsReload" type="button" class="settings-button" :disabled="Boolean(saving)" @click="reloadDraft">{{ t('storeSettings.reload') }}</button>
        </div>
      </form>
      <template #footer>
        <div class="settings-editor-actions">
          <button class="settings-button" type="button" :disabled="Boolean(saving)" @click="cancel">{{ t('storeSettings.cancel') }}</button>
          <button class="settings-button settings-primary" type="submit" :form="formId" :disabled="Boolean(saving) || needsReload">{{ t(saving ? 'storeSettings.saving' : 'storeSettings.save') }}</button>
        </div>
      </template>
    </AdminWorkspaceLayer>

    <AdminWorkspaceLayer v-model="preview" v-model:anchor="previewAnchor" :label="previewId" :desktop="false" :above="false"
      appearance="shell" variant="filters" :title="t('storeSettings.preview')" class="workspace-shell-layer settings-layer settings-preview-layer">
      <AdminSettingsMessagePreview v-if="preview" :shop="settings?.store_name || t('brand')" :reception="previewReception" />
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/admin-settings.css"></style>
