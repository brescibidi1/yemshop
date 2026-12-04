<script setup lang="ts">
import { availabilityValues, configurationLimits, configuredAvailability, configuredPrice, optionPresets, variantLabel, type ProductVariant } from '~~/shared/product-configuration'
import type { StudioConfigurationEditor } from '~/composables/useStudioConfiguration'
const props = defineProps<{ config: StudioConfigurationEditor; section: string; base: number | null; promo: number | null; retryable?: boolean }>()
const emit = defineEmits<{ retry: [] }>()
const { t } = useI18n()
const { model, matrix, variants, newIds, removed, message, generate } = props.config
const preset = ref('other')
const presets = optionPresets.map(item => ({ value: item.key, label: t('config.presets.' + item.key) }))
const availability = availabilityValues.map(value => ({ value, label: t('config.availability.' + value) }))
const variantAvailability = [{ value:'', label:t('config.inherit') }, ...availability]
const expanded = ref('')
const newId = () => crypto.randomUUID()
const customValuesOpen = reactive<Record<string, boolean>>({})
const customValueIds = reactive(new Set<string>())
const trackQuantity = ref(model.value.stock_quantity !== null)
watch(() => model.value.stock_quantity, quantity => {
  if (quantity !== null) trackQuantity.value = true
})
function setTracking(track: boolean) {
  trackQuantity.value = track
  if (!track) model.value.stock_quantity = null
}

function suggestions(option: typeof model.value.options[number]): readonly string[] {
  return optionPresets.find(item => item.name && item.name.toLowerCase() === option.name.trim().toLowerCase())?.values ?? []
}
function addOption() {
  const item = optionPresets.find(item => item.key === preset.value)
  if (!item || model.value.options.length >= configurationLimits.options) return
  const id = crypto.randomUUID()
  model.value.options.push({ id, name:item.name, values:[] })
}
function addValue(option: typeof model.value.options[number], label?: string) {
  if (option.values.length >= configurationLimits.values) return
  const id = newId()
  if (label === undefined) customValueIds.add(id)
  option.values.push({ id, label: label ?? '' })
}
function toggleValue(option: typeof model.value.options[number], label: string) {
  const index = option.values.findIndex(value => value.label === label)
  if (index < 0) addValue(option, label)
  else option.values.splice(index, 1)
}
function move<T>(rows: T[], index: number, direction: number) {
  const destination = index + direction
  if (destination < 0 || destination >= rows.length) return
  const [item] = rows.splice(index, 1)
  rows.splice(destination, 0, item!)
}
const bulkPrice = ref<number|null>(null)
const bulkStock = ref<number|null>(null)
const bulkState = ref('')
function setPrices(value: number | null) {
  for (const variant of variants.value) {
    variant.regular_price_xof = value
    if (value === null) variant.promotional_price_xof = null
  }
}
function editPrice(variant: ProductVariant, value: number|null) {
  variant.regular_price_xof = value
  if (value === null) variant.promotional_price_xof = null
}
</script>

<template>
  <div class="studio-configuration">
    <div v-if="message" class="studio-feedback config-feedback" data-error role="alert">
      <Icon name="solar:danger-circle-bold-duotone" aria-hidden="true" />
      <span>{{ t(message === 'staleProduct' ? 'studio.' + message : 'config.' + message) }}</span>
      <button v-if="retryable && message === 'configurationFailed'" class="studio-button" type="button" @click="emit('retry')">{{ t('studio.retry') }}</button>
    </div>
    <template v-if="section === 'variants'">
      <div class="config-row config-option-create">
        <StreetSelect v-model="preset" appearance="native" :label="t('config.preset')" :options="presets" />
        <button type="button" class="workspace-button" :disabled="model.options.length >= configurationLimits.options" @click="addOption"><Icon name="solar:add-square-linear" />{{ t('config.addOption') }}</button>
      </div>
      <p v-if="!model.options.length" class="config-note">{{ t('config.simple') }}</p>
      <section v-for="(option,index) in model.options" :key="option.id" class="config-group config-option-group">
        <div class="config-row">
          <StreetTextInput v-model="option.name" appearance="workspace" :label="t('config.optionName')" maxlength="70" />
          <button type="button" class="workspace-button config-icon" :aria-label="t('config.up')" :disabled="index === 0" @click="move(model.options,index,-1)"><Icon name="solar:alt-arrow-up-linear" /></button>
          <button type="button" class="workspace-button config-icon" :aria-label="t('config.down')" :disabled="index === model.options.length - 1" @click="move(model.options,index,1)"><Icon name="solar:alt-arrow-down-linear" /></button>
          <button type="button" class="workspace-button config-icon" :aria-label="t('config.removeOption')" @click="model.options.splice(index,1)"><Icon name="solar:trash-bin-trash-linear" /></button>
        </div>
        <div v-if="suggestions(option).length" class="config-chips">
          <button v-for="label in suggestions(option)" :key="label" type="button" class="workspace-button"
            :aria-pressed="option.values.some(value => value.label === label)"
            :disabled="option.values.length >= configurationLimits.values && !option.values.some(value => value.label === label)"
            @click="toggleValue(option,label)">{{ label }}</button>
        </div>
        <details class="studio-advanced" :open="customValuesOpen[option.id] || undefined" @toggle="customValuesOpen[option.id] = ($event.currentTarget as HTMLDetailsElement).open">
          <summary>{{ t('studio.native.customValues') }}<Icon name="solar:alt-arrow-down-linear" aria-hidden="true" /></summary>
          <div class="config-values">
          <div v-for="value in option.values.filter(value => customValueIds.has(value.id) || !suggestions(option).includes(value.label))" :key="value.id" class="config-row">
            <StreetTextInput v-model="value.label" appearance="workspace" :label="t('config.value')" hide-label maxlength="70" />
            <button type="button" class="workspace-button config-icon" :aria-label="t('config.removeValue')" @click="option.values = option.values.filter(item => item.id !== value.id)"><Icon name="solar:close-circle-linear" /></button>
          </div>
        </div>
          <button type="button" class="studio-inline" :disabled="option.values.length >= configurationLimits.values" @click="addValue(option)"><Icon name="solar:add-square-linear" aria-hidden="true" />{{ t('config.addValue') }}</button>
        </details>
      </section>
      <div v-if="model.options.length" class="config-row config-generate">
        <button type="button" class="workspace-button" :disabled="!matrix?.length" @click="generate"><Icon name="solar:widget-2-linear" />{{ t('config.generate') }}</button>
        <p class="config-note">{{ matrix ? t('config.possible',{ count:matrix.length }) : t('config.variantLimit') }}</p>
      </div>
      <div v-if="removed.length" class="studio-feedback studio-feedback-warning" role="status"><Icon name="solar:danger-triangle-bold-duotone" aria-hidden="true" />{{ t('config.removalPending',{ count:removed.length }) }}</div>
      <details v-if="variants.length" class="studio-advanced">
        <summary><Icon name="solar:alt-arrow-down-linear" aria-hidden="true" />{{ t('config.bulk') }}</summary>
        <div class="config-fields">
          <div class="config-row"><AdminStudioNumberField v-model="bulkPrice" currency :label="t('config.override')" /><button type="button" class="workspace-button" :disabled="bulkPrice == null || Number.isNaN(bulkPrice)" @click="setPrices(bulkPrice)">{{ t('config.apply') }}</button></div>
          <button type="button" class="workspace-button" @click="setPrices(null)">{{ t('config.inheritPrices') }}</button>
          <div class="config-row"><StreetSelect v-model="bulkState" appearance="native" :label="t('config.availabilityLabel')" :options="variantAvailability" /><button type="button" class="workspace-button" @click="variants.forEach(item => item.availability = availabilityValues.find(value => value === bulkState) ?? null)">{{ t('config.apply') }}</button></div>
          <div class="config-row"><AdminStudioNumberField v-model="bulkStock" :label="t('config.stock')" /><button type="button" class="workspace-button" :disabled="Number.isNaN(bulkStock)" @click="variants.forEach(item => item.stock_quantity = bulkStock)">{{ t('config.apply') }}</button></div>
        </div>
      </details>
      <section v-if="variants.length" class="config-variants" aria-labelledby="studio-variant-list">
        <h3 id="studio-variant-list">{{ t('studio.native.variantCount', variants.length) }}</h3>
        <article v-for="variant in variants" :key="variant.id" class="config-variant">
          <button type="button" :aria-expanded="expanded === variant.id" @click="expanded = expanded === variant.id ? '' : variant.id">
            <strong>{{ variantLabel(model.options,variant) }}</strong>
            <small v-if="!newIds.has(variant.id)">{{ t('config.newVariant') }}</small>
            <span class="config-variant-status" :data-state="configuredAvailability(model,variant)">{{ t('config.availability.' + configuredAvailability(model,variant)) }}</span>
            <Icon name="solar:alt-arrow-down-linear" aria-hidden="true" />
          </button>
          <div v-if="expanded === variant.id" class="config-fields">
            <div class="studio-setting-row"><StreetSwitch v-model="variant.is_active" compact :label="t('config.active')" /></div>
            <div class="studio-field-reference"><StreetTextInput :model-value="variant.reference ?? ''" appearance="workspace" :label="t('studio.reference')" maxlength="100" @update:model-value="variant.reference = $event?.trim() || null" /></div>
            <div class="config-grid">
              <div class="studio-field-money"><AdminStudioNumberField :model-value="variant.regular_price_xof" currency :label="t('config.override')" @update:model-value="editPrice(variant,$event)" /></div>
              <div v-if="variant.regular_price_xof !== null" class="studio-field-money"><AdminStudioNumberField v-model="variant.promotional_price_xof" currency :label="t('config.variantPromo')" /></div>
              <StreetSelect :model-value="variant.availability ?? ''" appearance="native" :label="t('config.availabilityLabel')" :options="variantAvailability" @update:model-value="variant.availability = availabilityValues.find(value => value === $event) ?? null" />
              <div class="studio-field-quantity"><AdminStudioNumberField v-model="variant.stock_quantity" :label="t('config.stockOptional')" /></div>
            </div>
            <span class="config-note">{{ t(variant.regular_price_xof === null ? 'config.inheritedPrice' : 'config.effectivePrice') }} <StreetPriceDisplay v-if="base !== null" :amount="configuredPrice(base,promo,variant).promo ?? configuredPrice(base,promo,variant).regular" /></span>
          </div>
        </article>
      </section>
    </template>

    <template v-else-if="section === 'availability'">
      <div class="config-availability-field"><StreetSelect v-model="model.availability" appearance="native" :label="t('config.availabilityLabel')" :options="availability" /></div>
      <template v-if="!model.options.length">
        <div class="config-group config-stock-setting">
          <div class="studio-setting-row"><StreetSwitch :model-value="trackQuantity" compact :label="t('studio.native.trackStock')" :hint="t('config.stockHint')" @update:model-value="setTracking" /></div>
          <div v-if="trackQuantity" class="studio-field-quantity"><AdminStudioNumberField v-model="model.stock_quantity" :label="t('config.stock')" /></div>
        </div>
      </template>
      <p v-else class="config-note">{{ t('config.variantStockHint') }}</p>
      <div class="config-availability-result">
        <Icon name="solar:eye-linear" aria-hidden="true" />
        <span>{{ t('config.result') }} <strong>{{ t('config.availability.' + configuredAvailability({ ...model, variants })) }}</strong></span>
      </div>
      <p class="config-note">{{ t('studio.native.whatsappStock') }}</p>
    </template>

    <template v-else>
      <section class="config-detail-section">
      <h3>{{ t('studio.native.specifications') }}</h3>
      <p v-if="!model.specifications.length" class="config-note">{{ t('studio.native.emptySpecifications') }}</p>
      <div v-for="(item,index) in model.specifications" :key="item.id" class="config-group config-specification">
        <StreetTextInput v-model="item.label" appearance="workspace" :label="t('config.label')" maxlength="100" />
        <StreetTextInput v-model="item.value" appearance="workspace" :label="t('config.value')" maxlength="500" />
        <div class="config-row">
          <button type="button" class="workspace-button config-icon" :aria-label="t('config.up')" :disabled="index === 0" @click="move(model.specifications,index,-1)"><Icon name="solar:alt-arrow-up-linear" /></button>
          <button type="button" class="workspace-button config-icon" :aria-label="t('config.down')" :disabled="index === model.specifications.length - 1" @click="move(model.specifications,index,1)"><Icon name="solar:alt-arrow-down-linear" /></button>
          <button type="button" class="workspace-button config-icon" :aria-label="t('config.remove')" @click="model.specifications.splice(index,1)"><Icon name="solar:trash-bin-trash-linear" /></button>
        </div>
      </div>
      <button class="workspace-button" type="button" :disabled="model.specifications.length >= configurationLimits.details" @click="model.specifications.push({ id:newId(), label:'', value:'' })"><Icon name="solar:add-square-linear" />{{ t('config.addSpecification') }}</button>
      </section>
      <section class="config-detail-section">
      <h3>{{ t('config.highlights') }}</h3>
      <p v-if="!model.highlights.length" class="config-note">{{ t('studio.native.emptyHighlights') }}</p>
      <div v-for="(item,index) in model.highlights" :key="item.id" class="config-row">
        <StreetTextInput v-model="item.body" appearance="workspace" :label="t('config.highlight')" maxlength="250" />
        <button type="button" class="workspace-button config-icon" :aria-label="t('config.up')" :disabled="index === 0" @click="move(model.highlights,index,-1)"><Icon name="solar:alt-arrow-up-linear" /></button>
        <button type="button" class="workspace-button config-icon" :aria-label="t('config.down')" :disabled="index === model.highlights.length - 1" @click="move(model.highlights,index,1)"><Icon name="solar:alt-arrow-down-linear" /></button>
        <button type="button" class="workspace-button config-icon" :aria-label="t('config.remove')" @click="model.highlights.splice(index,1)"><Icon name="solar:trash-bin-trash-linear" /></button>
      </div>
      <button class="workspace-button" type="button" :disabled="model.highlights.length >= configurationLimits.details" @click="model.highlights.push({ id:newId(), body:'' })"><Icon name="solar:add-square-linear" />{{ t('config.addHighlight') }}</button>
      </section>
    </template>
  </div>
</template>
