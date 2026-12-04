<script setup lang="ts">
import { formatCheckoutMessage } from '~/utils/checkout'
import type { CartLine } from '~/composables/useShopCart'
import { normalizeCustomerPhone, type Reception } from '~~/shared/store-settings'

const props = defineProps<{ shop: string; reception: Reception }>()
const { t, formatPrice } = useShopText()
const price = 24500
const lines: CartLine[] = [{
  piece: { id: 'example', reference: 'SL-EX-01', slug: 'exemple', category: 'sneakers', price, sizes: ['40'], images: [] },
  size: '40', quantity: 2,
}]
const message = computed(() => formatCheckoutMessage(lines, {
  name: t('storeSettings.previewCustomer'),
  phone: normalizeCustomerPhone('0100000000'),
  reception: props.reception,
  city: 'Cotonou',
  neighborhood: 'Centre-ville',
  directions: '',
  note: '',
}, price * 2, () => t('storeSettings.previewProduct'), formatPrice, props.shop).map(line => ({
  text: line.replace(/^\*|\*$/g, ''), emphasis: line.startsWith('*'),
})))
</script>

<template>
  <div class="settings-preview">
    <p class="settings-preview-note">{{ t('storeSettings.example') }}</p>
    <div class="settings-message">
      <p v-for="(line, index) in message" :key="index" :data-space="!line.text || undefined">
        <strong v-if="line.emphasis">{{ line.text }}</strong><template v-else>{{ line.text }}</template>
      </p>
    </div>
  </div>
</template>
