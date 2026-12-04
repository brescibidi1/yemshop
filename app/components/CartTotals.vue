<script setup lang="ts">
import type { gsap } from 'gsap'

defineProps<{ drawer?: boolean }>()
const { t } = useI18n()
const { subtotal, savings, count } = useShopCart()
const { $gsap } = useNuxtApp()
const total = useTemplateRef<HTMLElement>('total')
const root = useTemplateRef<HTMLElement>('root')
const support = useShopWhatsApp()
const store = useStorefrontSettings()
let context: gsap.Context | undefined
let pulse: gsap.core.Tween | undefined
onMounted(() => {
  if (!root.value || !$gsap) return
  context = $gsap.context(() => {}, root.value)
})
watch([subtotal, savings, count], () => {
  if (!total.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  pulse?.revert()
  context?.add(() => { pulse = $gsap.from(total.value, { y:3, opacity:.65, duration:.18, clearProps:'transform,opacity' }) })
}, { flush:'post' })
onUnmounted(() => context?.revert())
</script>

<template>
  <section ref="root" class="cart-totals" data-retail-surface="dark" :data-drawer="drawer || undefined">
    <h2 v-if="!drawer">{{ t('cart.summary') }}</h2>
    <p v-if="drawer" class="summary-count">{{ t('cart.itemCount', count) }}</p>
    <dl>
      <div v-if="savings"><dt>{{ t('cart.beforeDiscount') }}</dt><dd><StreetPriceDisplay :amount="subtotal + savings" /></dd></div>
      <div v-if="savings" class="summary-savings"><dt>{{ t('cart.savings') }}</dt><dd>−<StreetPriceDisplay :amount="savings" /></dd></div>
      <div><dt>{{ t(store?.delivery.enabled ? 'cart.delivery' : 'checkout.reception') }}</dt><dd>{{ t(store?.delivery.enabled ? 'cart.deliveryPending' : store?.pickup.enabled ? 'checkout.pickup' : 'commerce.unavailable') }}</dd></div>
      <div ref="total" class="summary-total"><dt>{{ t('cart.merchandiseTotal') }}</dt><dd><StreetPriceDisplay :amount="subtotal" /></dd></div>
    </dl>
    <CartCheckout />
    <slot />
    <component v-if="!drawer" :is="support ? 'a' : 'span'" class="summary-support" :aria-disabled="!support || undefined" :href="support || undefined" :target="support ? '_blank' : undefined" :rel="support ? 'noopener noreferrer' : undefined">
      <WhatsAppLogo /> {{ t('cart.support') }}
    </component>
  </section>
</template>

<style scoped>
.cart-totals { display:grid; gap:.75rem; background:var(--street-page); color:var(--street-text); }
.cart-totals:not([data-drawer]) { padding:clamp(1rem,2.6vw,2rem); border-radius:1rem; }
.cart-totals h2 { font:600 clamp(1.6rem,3vw,2.2rem)/1.13 var(--street-font-display); }
.cart-totals dl { display:grid; gap:.35rem; font-size:.82rem; }
.cart-totals dl > div { display:flex; align-items:baseline; justify-content:space-between; gap:.5rem; }
.cart-totals dd { margin:0; text-align:end; }
.summary-count { font-size:.72rem; color:var(--street-text-muted); }
.summary-savings { color:var(--street-accent-ink); }
.cart-totals .summary-total { padding-top:.58rem; margin-top:.2rem; border-top:1px solid var(--street-border); font-weight:750; font-size:.9rem; }
.summary-total dd { font-size:1rem; }
.summary-support { display:flex; align-items:center; justify-content:center; gap:.45rem; min-height:44px; font-size:.8rem; }
.summary-support:is(a):hover { text-decoration:underline; }
</style>
