<script setup lang="ts">
defineProps<{ compact?: boolean }>()
const { t } = useI18n()
const url = useCartCheckoutIntent()
const feedback = ref(false)
const description = useId()
watch(url, () => { feedback.value = false })
</script>

<template>
  <div class="cart-checkout-wrap" :data-compact="compact || undefined">
    <component
      :is="url ? 'a' : 'button'"
      class="cart-checkout"
      :href="url || undefined"
      :type="url ? undefined : 'button'"
      :aria-disabled="!url || undefined"
      :aria-describedby="!url ? description : undefined"
      :target="url ? '_blank' : undefined"
      :rel="url ? 'noopener noreferrer' : undefined"
      @click="!url && (feedback = true)"
    >
      <WhatsAppLogo />
      <span>{{ t('cart.checkout') }}</span>
      <Icon v-if="!compact" name="ph:arrow-up-right-bold" aria-hidden="true" />
    </component>
    <span v-if="!url" :id="description" class="sr-only">{{ t('cart.unavailable') }}</span>
    <p v-if="feedback && !url" class="checkout-feedback" role="status">{{ t('cart.unavailable') }}</p>
  </div>
</template>

<style scoped>
.cart-checkout-wrap { position:relative; }
.cart-checkout { width:100%; min-height:46px; display:flex; align-items:center; justify-content:center; gap:.55rem; padding:.5rem .65rem; border-radius:.65rem; background:var(--street-action); color:var(--street-on-action); font:750 .83rem/1.2 var(--street-font-body); }
.cart-checkout :deep(svg) { flex:none; width:1.05rem; height:1.05rem; }
.cart-checkout:is(a):hover { background:var(--street-action-hover); }
.cart-checkout[aria-disabled=true] { cursor:not-allowed; }
.checkout-feedback { margin-top:.45rem; font-size:.74rem; color:var(--street-text-muted); }
[data-compact] .checkout-feedback { position:absolute; inset:auto 0 calc(100% + .8rem) auto; width:max-content; max-width:calc(100vw - 2rem); padding:.55rem .7rem; border:1px solid var(--street-border); border-radius:.55rem; background:var(--street-page); }
</style>
