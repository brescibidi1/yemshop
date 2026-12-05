<script setup lang="ts">
import type { gsap } from 'gsap'
import { formatPhone, normalizeStorePhone, settingsLimits, type SettingsGroup } from '~~/shared/store-settings'

type Draft = { name: string; email: string; number: string; instagram: string; snapchat: string; enabled: boolean; information: string }
const model = defineModel<Draft>({ required: true })
const props = defineProps<{ group: Exclude<SettingsGroup, 'orders'>; disabled?: boolean; errors: Partial<Record<keyof Draft, string>> }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const conditions = useTemplateRef<HTMLElement>('conditions')
const textarea = useId()
let motion: gsap.Context | undefined
onMounted(() => { if ($gsap && root.value) motion = $gsap.context(() => {}, root.value) })
watch(() => model.value.enabled, () => {
  if (conditions.value && motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    motion.add(() => $gsap.from(conditions.value, { y: 4, opacity: .5, duration: .18, overwrite: true, clearProps: 'opacity,transform' }))
  }
}, { flush: 'post' })
onUnmounted(() => motion?.revert())
function formatNumber() {
  const number = normalizeStorePhone(model.value.number)
  if (number) model.value.number = formatPhone(number.slice(4))
}
</script>

<template>
  <div ref="root" class="settings-fields">
    <template v-if="group === 'identity'">
      <p class="settings-editor-intro">{{ t('storeSettings.identityHelp') }}</p>
      <StreetTextInput v-model="model.name" appearance="workspace" :label="t('storeSettings.name')" :maxlength="settingsLimits.name"
        autocomplete="organization" required :error="errors.name" :disabled="disabled" />
      <StreetTextInput v-model="model.email" appearance="workspace" type="email" :label="t('storeSettings.email')" :maxlength="settingsLimits.email"
        autocomplete="email" :hint="t('storeSettings.optional')" :error="errors.email" :disabled="disabled" />
    </template>
    <template v-else-if="group === 'whatsapp'">
      <p class="settings-editor-intro">{{ t('storeSettings.whatsappHelp') }}</p>
      <StreetTextInput v-model="model.number" class="settings-phone-field" appearance="workspace" type="tel" :label="t('storeSettings.number')"
        maxlength="40" prefix="+229" autocomplete="tel-national" placeholder="01 XX XX XX XX" :error="errors.number"
        :hint="t('storeSettings.numberHelp')" :disabled="disabled" @blur="formatNumber" />
    </template>
    <template v-else-if="group === 'social'">
      <p class="settings-editor-intro">{{ t('storeSettings.socialHelp') }}</p>
      <StreetTextInput v-model="model.instagram" appearance="workspace" label="Instagram" icon="shop-brand:instagram" maxlength="240"
        autocomplete="off" :error="errors.instagram" :disabled="disabled" />
      <StreetTextInput v-model="model.snapchat" appearance="workspace" label="Snapchat" icon="shop-brand:snapchat" maxlength="240"
        autocomplete="off" :error="errors.snapchat" :disabled="disabled" />
    </template>
    <template v-else-if="group === 'returns'">
      <div class="settings-conditions">
        <label :for="textarea">{{ t('assistance.returns.settingsLabel') }}</label>
        <textarea :id="textarea" v-model="model.information" rows="6" :maxlength="settingsLimits.information"
          :aria-describedby="textarea + '-hint'" :disabled="disabled" />
        <small :id="textarea + '-hint'">{{ t('assistance.returns.settingsHelp') }}</small>
      </div>
    </template>
    <template v-else>
      <AdminSettingsSwitch :enabled="model.enabled" :label="t('storeSettings.service.' + group + '.switch')"
        :hint="t('storeSettings.service.' + group + '.switchHelp')" :disabled="disabled" @change="model.enabled = $event" />
      <div v-if="model.enabled" ref="conditions" class="settings-conditions">
        <label :for="textarea">{{ t('storeSettings.service.' + group + '.information') }}</label>
        <textarea :id="textarea" v-model="model.information" rows="4" :maxlength="settingsLimits.information"
          :aria-describedby="textarea + '-hint'" :disabled="disabled" />
        <small :id="textarea + '-hint'">{{ t('storeSettings.service.' + group + '.publicHelp') }}</small>
      </div>
      <p class="settings-editor-intro">{{ t('storeSettings.service.' + group + '.commercialHelp') }}</p>
    </template>
  </div>
</template>
