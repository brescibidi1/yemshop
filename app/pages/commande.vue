<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'
import { cartLineKey, cartLinePricing, cartLineVariant, cartTotals, isCartVariantAvailable } from '~/composables/useShopCart'
import { formatCheckoutMessage, formatPhone, nationalPhone, normalizeCustomerPhone, type Reception } from '~/utils/checkout'
import type { CatalogQuote } from '~~/shared/public-catalog'
import { productDiscount, validPrice } from '~/utils/shopPricing'

definePageMeta({ layout: 'checkout' })
const { t, pieceName, formatPrice } = useShopText()
const { lines, ready } = useShopCart()
const direct = useDirectCheckout()
const { data: catalog, refresh: refreshCatalog } = await useShopCatalog()
const { data: storeData, refresh: refreshSettings } = await usePublicStoreSettings()
const store = computed(() => storeData.value?.settings)
const route = useRoute()
const { $gsap } = useNuxtApp()
const makeOrder = useWhatsAppOrder()
const receptionOptions = computed(() => (['delivery', 'pickup'] as const).filter(option => store.value?.[option].enabled))
const fromProduct = computed(() => route.query.mode === 'produit')
const selection = computed(() => {
  if (!fromProduct.value) return lines.value
  if (!direct.value) return []
  const line = direct.value
  const piece = catalog.value?.products.find(item => item.id === line.piece.id)
  return [{ ...line, piece: piece ?? { ...line.piece, availability: 'unavailable' as const } }]
})
const editLink = computed(() => fromProduct.value && direct.value ? storefront.products + '/' + direct.value.piece.slug : storefront.cart)
const totals = computed(() => cartTotals(selection.value))
function validLine(line: typeof lines.value[number]) {
  return validPrice(cartLinePricing(line).price) && Number.isSafeInteger(line.quantity) && line.quantity > 0
    && isCartVariantAvailable(line.piece, line.size, line.color ?? '', line.variantId)
}
const canReview = computed(() => selection.value.some(validLine))
const unavailable = computed(() => !Number.isSafeInteger(totals.value.subtotal) || selection.value.some(line => !validLine(line)))
const customer = reactive({ name:'', phone:'', phoneForeign:false, reception: (receptionOptions.value.length === 1 ? receptionOptions.value[0] : '') as Reception | '', city:'', neighborhood:'', directions:'', note:'' })
watch(receptionOptions, options => {
  if (!options.includes(customer.reception as Reception)) customer.reception = options.length === 1 ? options[0]! : ''
})
const submitted = ref(false)
const result = ref('')
const handingOff = ref(false)
const expanded = ref(false)
const showBar = ref(false)
const top = ref(0)
const sticky = ref(false)
const root = useTemplateRef<HTMLElement>('root')
const summary = useTemplateRef<HTMLElement>('summary')
const submitButton = useTemplateRef<HTMLElement>('submitButton')
const form = useTemplateRef<HTMLFormElement>('form')
let context: gsap.Context | undefined
let observer: ResizeObserver | undefined
let frame = 0
let header: Element | null
let footer: Element | null
const errors = computed(() => ({
  name: customer.name.trim() ? '' : t('checkout.requiredName'),
  phone: !customer.phoneForeign && normalizeCustomerPhone(customer.phone) ? '' : t('checkout.invalidPhone'),
  reception: customer.reception ? '' : t('checkout.requiredReception'),
  city: customer.reception === 'delivery' && !customer.city.trim() ? t('checkout.requiredCity') : '',
  neighborhood: customer.reception === 'delivery' && !customer.neighborhood.trim() ? t('checkout.requiredNeighborhood') : '',
}))
const shownLines = computed(() => expanded.value ? selection.value : selection.value.slice(0, 3))

useSeoMeta({ title: () => t('checkout.title') + ' — ' + t('brand'), robots: 'noindex, follow' })

function phoneInput(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  if ((event as InputEvent).isComposing) return
  const before = input.value
  const caret = input.selectionStart ?? before.length
  const digits = nationalPhone(before)
  const prefixLength = before.replace(/\D/g, '').length - digits.length
  const wanted = Math.max(0, before.slice(0, caret).replace(/\D/g, '').length - prefixLength)
  const paste = (event as InputEvent).inputType === 'insertFromPaste'
  const explicitPrefix = /^\s*(?:\+|00)/.test(before)
  customer.phoneForeign = explicitPrefix
    ? !/^\s*(?:\+|00)229/.test(before)
    : customer.phoneForeign && !paste && !!before
  customer.phone = digits.slice(0, 25)
  const display = formatPhone(customer.phone)
  input.value = display
  let position = 0
  let count = 0
  while (position < display.length && count < wanted) if (display[position++] !== ' ') count++
  input.setSelectionRange(position, position)
}

function phoneKey(event: KeyboardEvent) {
  const input = event.currentTarget as HTMLInputElement
  const start = input.selectionStart
  if (start === null || start !== input.selectionEnd) return
  if (event.key === 'Backspace' && input.value[start - 1] === ' ') {
    event.preventDefault()
    input.setRangeText('', start - 2, start, 'end')
    phoneInput(event)
  }
  if (event.key === 'Delete' && input.value[start] === ' ') {
    event.preventDefault()
    input.setRangeText('', start, start + 2, 'end')
    phoneInput(event)
  }
}

function snapshotSelection() {
  return selection.value.map(line => ({
    id: line.piece.id, variantId: line.variantId, quantity: line.quantity, price: cartLinePricing(line).price,
  }))
}

async function submit() {
  if (handingOff.value) return
  submitted.value = true
  result.value = ''
  if (!store.value?.acceptingOrders || !receptionOptions.value.length) { result.value = t('checkout.unavailable'); return }
  const invalid = Object.entries(errors.value).find(([, error]) => error)
  if (invalid) {
    void nextTick(() => form.value?.querySelector<HTMLElement>(`[name="${invalid[0]}"]`)?.focus())
    return
  }
  if (unavailable.value || !customer.reception) { result.value = t('checkout.invalidSelection'); return }
  if (catalog.value?.mode !== 'live' || import.meta.dev) {
    result.value = t('checkout.unavailable')
    return
  }
  const snapshot = snapshotSelection()
  const fingerprint = JSON.stringify(snapshot)
  const customerSnapshot = { ...customer, reception: customer.reception, phone: normalizeCustomerPhone(customer.phone) }
  handingOff.value = true
  try {
    const quote = await $fetch<CatalogQuote>('/api/catalog/quote', {
      method: 'POST', body: { reception: customerSnapshot.reception, items: snapshot.map(({ id, variantId, quantity }) => ({ id, variantId, quantity })) },
    })
    if (fingerprint !== JSON.stringify(snapshotSelection()) || quote.prices.length !== snapshot.length
      || quote.prices.some((price, index) => price !== snapshot[index]?.price) || quote.total !== totals.value.subtotal) {
      await refreshCatalog()
      result.value = t('publicCatalog.priceChanged')
      return
    }
    if (JSON.stringify(customerSnapshot) !== JSON.stringify({ ...customer, phone: normalizeCustomerPhone(customer.phone) })) {
      result.value = t('publicCatalog.review')
      return
    }
    const message = formatCheckoutMessage(selection.value, customerSnapshot, quote.total, line => pieceName(line.piece), formatPrice, store.value?.name || t('brand'))
    const url = makeOrder(message, quote.whatsapp)
    if (!url) { result.value = t('checkout.unavailable'); return }
    if (url.length > 4000) { result.value = t('checkout.messageTooLong'); return }
    window.location.assign(url)
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    if (status === 422) { await refreshSettings(); result.value = t('checkout.unavailable'); return }
    if (status === 409) await refreshCatalog()
    result.value = t(status === 409 ? 'publicCatalog.selectionChanged' : 'publicCatalog.quoteFailed')
  } finally {
    handingOff.value = false
  }
}

function resetHandoff() { handingOff.value = false }

function measure() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    const viewport = window.visualViewport
    const bottom = (viewport?.height ?? window.innerHeight) + (viewport?.offsetTop ?? 0)
    top.value = header?.getBoundingClientRect().height ?? 0
    sticky.value = Boolean(summary.value && summary.value.offsetHeight + top.value + 28 < window.innerHeight)
    const editing = document.activeElement?.matches('input, textarea')
    const keyboard = (viewport?.height ?? window.innerHeight) < window.innerHeight - 100
    showBar.value = window.matchMedia('(max-width: 767px)').matches && !editing && !keyboard
      && Boolean(submitButton.value && submitButton.value.getBoundingClientRect().top >= bottom)
      && Boolean(footer && footer.getBoundingClientRect().top >= bottom)
  })
}

function animateHeight(element: Element, done: () => void, opening: boolean) {
  if (!context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return }
  context.add(() => {
    const height = (element as HTMLElement).offsetHeight
    $gsap.fromTo(element, { height:opening ? 0 : height, opacity:opening ? .55 : 1, overflow:'hidden' }, {
      height:opening ? height : 0, opacity:opening ? 1 : .55, duration:.23, overwrite:true, ease:'power2.out',
      clearProps:'height,opacity,overflow', onComplete:done,
    })
  })
}

function review() {
  summary.value?.scrollIntoView({ block:'start' })
  summary.value?.querySelector<HTMLElement>('h2')?.focus({ preventScroll:true })
}

watch(expanded, (open) => {
  if (!open || !context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rows = summary.value?.querySelectorAll('.selection-list li:nth-child(n+4)')
  if (rows?.length) context.add(() => $gsap.from(rows, { y:4, opacity:.65, duration:.2, clearProps:'transform,opacity' }))
}, { flush:'post' })

onMounted(() => {
  header = document.querySelector('.checkout-header')
  footer = document.querySelector('.checkout-footer')
  observer = new ResizeObserver(measure)
  if (header) observer.observe(header)
  if (root.value) observer.observe(root.value)
  if (summary.value) observer.observe(summary.value)
  window.addEventListener('scroll', measure, { passive:true })
  window.addEventListener('resize', measure)
  window.addEventListener('focusin', measure)
  window.addEventListener('focusout', measure)
  window.addEventListener('pageshow', resetHandoff)
  window.addEventListener('focus', resetHandoff)
  window.visualViewport?.addEventListener('resize', measure)
  measure()
  if (root.value && $gsap) {
    context = $gsap.context(() => {
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        $gsap.from('.checkout-intro', { y:8, opacity:.7, duration:.28, ease:'power2.out', clearProps:'transform,opacity' })
      }
    }, root.value)
  }
})
watch(summary, (next, old) => {
  if (old) observer?.unobserve(old)
  if (next) observer?.observe(next)
  measure()
}, { flush:'post' })
onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('scroll', measure)
  window.removeEventListener('resize', measure)
  window.removeEventListener('focusin', measure)
  window.removeEventListener('focusout', measure)
  window.removeEventListener('pageshow', resetHandoff)
  window.removeEventListener('focus', resetHandoff)
  window.visualViewport?.removeEventListener('resize', measure)
  cancelAnimationFrame(frame)
  context?.revert()
})
</script>

<template>
  <main ref="root" class="street-container checkout" :style="{ '--checkout-top': top + 'px' }">
    <section v-if="ready && canReview && !store?.acceptingOrders" class="checkout-empty">
      <h1>{{ t('checkout.title') }}</h1>
      <p role="status">{{ t('checkout.unavailable') }}</p>
      <NuxtLink :to="editLink" class="checkout-submit">{{ t('checkout.editSelection') }}</NuxtLink>
    </section>
    <template v-else-if="ready && canReview">
      <header class="checkout-intro">
        <h1>{{ t('checkout.title') }}</h1>
        <p>{{ t('checkout.intro') }}</p>
      </header>

      <form id="checkout-form" ref="form" class="checkout-grid" novalidate @submit.prevent="submit">
        <div class="checkout-form">
          <section class="checkout-block" aria-labelledby="checkout-contact">
            <h2 id="checkout-contact">{{ t('checkout.contact') }}</h2>
            <div class="checkout-fields contact-fields">
              <label>
                <span>{{ t('checkout.name') }}</span>
                <input v-model="customer.name" name="name" autocomplete="name" maxlength="100" required :aria-invalid="submitted && !!errors.name || undefined" :aria-describedby="submitted && errors.name ? 'checkout-name-error' : undefined">
                <span v-if="submitted && errors.name" id="checkout-name-error" class="field-error">{{ errors.name }}</span>
              </label>
              <label>
                <span>{{ t('checkout.phone') }}</span>
                <span class="checkout-phone">
                  <span aria-hidden="true">+229</span>
                  <input :value="formatPhone(customer.phone)" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="01 XX XX XX XX" required :aria-invalid="submitted && !!errors.phone || undefined" :aria-describedby="submitted && errors.phone ? 'checkout-phone-country checkout-phone-error' : 'checkout-phone-country'" @input="phoneInput" @compositionend="phoneInput" @keydown="phoneKey">
                </span>
                <span id="checkout-phone-country" class="sr-only">{{ t('checkout.phoneCountry') }}</span>
                <span v-if="submitted && errors.phone" id="checkout-phone-error" class="field-error">{{ errors.phone }}</span>
              </label>
            </div>
          </section>

          <fieldset v-if="receptionOptions.length > 1" class="checkout-block">
            <legend>{{ t('checkout.reception') }}</legend>
            <div class="checkout-methods">
              <label v-for="option in receptionOptions" :key="option">
                <input v-model="customer.reception" class="sr-only" name="reception" type="radio" :value="option" required :aria-invalid="submitted && !!errors.reception || undefined" :aria-describedby="submitted && errors.reception ? 'checkout-reception-error' : undefined">
                <span class="checkout-method">
                  <Icon :name="option === 'delivery' ? 'ph:truck' : 'ph:shopping-bag'" aria-hidden="true" />
                  <span><strong>{{ t('checkout.' + option) }}</strong><small>{{ store?.[option].information || t('checkout.' + option + 'Copy') }}</small></span>
                </span>
              </label>
            </div>
            <p v-if="submitted && errors.reception" id="checkout-reception-error" class="field-error">{{ errors.reception }}</p>
          </fieldset>
          <section v-else-if="customer.reception" class="checkout-block checkout-single">
            <h2>{{ t('checkout.reception') }}</h2>
            <div class="checkout-method">
              <Icon :name="customer.reception === 'delivery' ? 'ph:truck' : 'ph:shopping-bag'" aria-hidden="true" />
              <span><strong>{{ t('checkout.' + customer.reception) }}</strong><small>{{ store?.[customer.reception].information || t('checkout.' + customer.reception + 'Copy') }}</small></span>
            </div>
          </section>

          <Transition :css="false" @enter="(el, done) => animateHeight(el, done, true)" @leave="(el, done) => animateHeight(el, done, false)">
            <section v-if="customer.reception === 'delivery'" class="checkout-block" aria-labelledby="checkout-delivery">
              <h2 id="checkout-delivery">{{ t('checkout.address') }}</h2>
              <div class="checkout-fields">
                <label>
                  <span>{{ t('checkout.city') }}</span>
                  <input v-model="customer.city" name="city" autocomplete="address-level2" maxlength="100" required :aria-invalid="submitted && !!errors.city || undefined" :aria-describedby="submitted && errors.city ? 'checkout-city-error' : undefined">
                  <span v-if="submitted && errors.city" id="checkout-city-error" class="field-error">{{ errors.city }}</span>
                </label>
                <label>
                  <span>{{ t('checkout.neighborhood') }}</span>
                  <input v-model="customer.neighborhood" name="neighborhood" autocomplete="address-level3" maxlength="100" required :aria-invalid="submitted && !!errors.neighborhood || undefined" :aria-describedby="submitted && errors.neighborhood ? 'checkout-neighborhood-error' : undefined">
                  <span v-if="submitted && errors.neighborhood" id="checkout-neighborhood-error" class="field-error">{{ errors.neighborhood }}</span>
                </label>
                <label class="checkout-full">
                  <span>{{ t('checkout.directions') }} <small>{{ t('checkout.optional') }}</small></span>
                  <input v-model="customer.directions" name="directions" maxlength="240" :placeholder="t('checkout.directionsHint')">
                </label>
              </div>
            </section>
          </Transition>

          <section class="checkout-block">
            <label class="checkout-note">
              <span>{{ t('checkout.note') }} <small>{{ t('checkout.optional') }}</small></span>
              <textarea v-model="customer.note" name="note" rows="2" maxlength="300" :placeholder="t('checkout.noteHint')" />
            </label>
            <p class="checkout-privacy"><Icon name="ph:lock-simple" aria-hidden="true" /> {{ t('checkout.privacyNotice') }}</p>
          </section>
        </div>

        <aside ref="summary" class="checkout-summary" data-retail-surface="dark" :data-sticky="sticky || undefined">
          <div class="selection-heading">
            <div><h2 tabindex="-1">{{ t('checkout.selection') }}</h2><p>{{ t('cart.itemCount', totals.count) }}</p></div>
            <NuxtLink :to="editLink">{{ t('checkout.editSelection') }} <Icon name="ph:arrow-up-right" aria-hidden="true" /></NuxtLink>
          </div>
          <ul id="checkout-selection" class="selection-list">
            <li v-for="line in shownLines" :key="cartLineKey(line)">
              <img v-if="line.piece.images[0]" :src="line.piece.images[0]" alt="" width="58" height="58">
              <span v-else class="selection-image" aria-hidden="true" />
              <div class="selection-product">
                <strong>{{ pieceName(line.piece) }}</strong>
                <small v-if="cartLineVariant(line)">{{ cartLineVariant(line)?.label }}</small>
                <small v-else-if="line.size || line.color">{{ [line.size, line.color].filter(Boolean).join(' · ') }}</small>
                <span class="selection-price">
                  <StreetPriceDisplay :amount="cartLinePricing(line).price" />
                  <del v-if="productDiscount(cartLinePricing(line))"><StreetPriceDisplay :amount="productDiscount(cartLinePricing(line))!.previousPrice" /></del>
                </span>
              </div>
              <span class="selection-quantity" :aria-label="t('checkout.quantity', { count: line.quantity })">×{{ line.quantity }}</span>
            </li>
          </ul>
          <button v-if="selection.length > 3" class="selection-toggle" type="button" :aria-expanded="expanded" aria-controls="checkout-selection" @click="expanded = !expanded">
            {{ t(expanded ? 'checkout.collapse' : 'checkout.expand') }} <Icon :name="expanded ? 'ph:caret-up' : 'ph:caret-down'" aria-hidden="true" />
          </button>
          <dl class="selection-totals">
            <div v-if="totals.savings"><dt>{{ t('cart.beforeDiscount') }}</dt><dd><StreetPriceDisplay :amount="totals.subtotal + totals.savings" /></dd></div>
            <div v-if="totals.savings" class="selection-savings"><dt>{{ t('cart.savings') }}</dt><dd>−<StreetPriceDisplay :amount="totals.savings" /></dd></div>
            <div><dt>{{ t(customer.reception ? 'checkout.' + customer.reception : 'checkout.reception') }}</dt><dd>{{ t(customer.reception === 'pickup' ? 'storeSettings.public.pickupShort' : 'cart.deliveryPending') }}</dd></div>
            <div class="selection-total"><dt>{{ t('cart.merchandiseTotal') }}</dt><dd><StreetPriceDisplay :amount="totals.subtotal" /></dd></div>
          </dl>
          <nav class="checkout-legal" :aria-label="t('editorialLegal.checkoutLinks')" aria-describedby="checkout-legal-new-tab">
            <NuxtLink :to="storefront.terms" target="_blank" rel="noopener">{{ t('checkout.terms') }}</NuxtLink>
            <NuxtLink :to="storefront.shipping" target="_blank" rel="noopener">{{ t('footer.shipping') }}</NuxtLink>
            <NuxtLink :to="storefront.privacy" target="_blank" rel="noopener">{{ t('checkout.privacy') }}</NuxtLink>
          </nav>
          <span id="checkout-legal-new-tab" class="sr-only">{{ t('editorialLegal.newTab') }}</span>
          <button ref="submitButton" class="checkout-submit" type="submit" :disabled="handingOff"><WhatsAppLogo /><span class="checkout-submit-desktop">{{ t('checkout.send') }}</span><span class="checkout-submit-mobile">{{ t('checkout.sendMobile') }}</span><Icon name="ph:arrow-up-right" aria-hidden="true" /></button>
          <p class="selection-help">{{ t('checkout.handoff') }}</p>
          <p v-if="result" class="selection-error" role="alert">{{ result }}</p>
        </aside>
      </form>

      <Transition name="checkout-bar">
        <div v-if="showBar" class="checkout-mobile" data-retail-surface="dark">
          <StreetPriceDisplay :amount="totals.subtotal" />
          <button class="checkout-submit" type="button" @click="review"><Icon name="ph:arrow-down-bold" aria-hidden="true" />{{ t('checkout.review') }}</button>
        </div>
      </Transition>
    </template>
    <section v-else-if="ready" class="checkout-empty">
      <h1>{{ t('checkout.empty') }}</h1>
      <p>{{ t(fromProduct ? 'checkout.expired' : 'checkout.emptyCopy') }}</p>
      <NuxtLink :to="fromProduct ? storefront.collections : storefront.cart" class="checkout-submit">{{ t(fromProduct ? 'cart.explore' : 'checkout.back') }} <Icon name="ph:arrow-right" aria-hidden="true" /></NuxtLink>
    </section>
  </main>
</template>

<style scoped>
.checkout { --street-container:78rem; padding-block:clamp(1.45rem,4vw,3.4rem) clamp(2rem,5vw,4.7rem); }
.checkout-intro { margin-bottom:clamp(1.4rem,3.3vw,2.65rem); }
.checkout-intro h1,.checkout-empty h1 { font:600 clamp(2.2rem,5vw,4.15rem)/1.03 var(--street-font-display); }
.checkout-intro h1::after { content:''; display:block; width:2.4rem; height:4px; margin-top:.62rem; transform:skewX(-25deg); background:var(--street-accent); }
.checkout-intro p,.checkout-empty p { margin-top:.8rem; color:var(--street-text-muted); font-size:clamp(.85rem,1.7vw,1rem); }
.checkout-grid { display:grid; grid-template-columns:minmax(0,1.35fr) minmax(0,.9fr); gap:clamp(1.4rem,5vw,5rem); align-items:start; }
.checkout-form { min-width:0; display:grid; gap:1.4rem; }
.checkout-block { min-width:0; padding:0 0 1.25rem; border:none; border-bottom:1px solid var(--street-border); }
.checkout-block:last-child { border-bottom:0; padding-bottom:0; }
.checkout-block h2,.checkout-block legend { margin-bottom:.75rem; font:600 1.38rem/1.2 var(--street-font-display); }
.checkout-fields { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.85rem; }
.checkout-fields label,.checkout-note { display:grid; align-content:start; gap:.35rem; min-width:0; font-size:.82rem; font-weight:700; }
.checkout-full { grid-column:1 / -1; }
.checkout :is(input:not([type=radio]),textarea) { width:100%; min-width:0; min-height:51px; border:1px solid var(--street-border); background:var(--street-surface); color:var(--street-text); border-radius:.62rem; padding:.65rem .8rem; font:500 1rem/1.4 var(--street-font-body); scroll-margin-block:calc(var(--checkout-top) + 1.75rem) 6rem; }
.checkout input::placeholder,.checkout textarea::placeholder { color:var(--street-text-muted); font-size:.83rem; }
.checkout :is(input,textarea)[aria-invalid=true],.checkout-phone:has(input[aria-invalid=true]) { border-color:var(--street-error); }
.checkout :is(input,textarea):focus-visible { outline:2px solid var(--street-focus); outline-offset:0; }
.checkout-phone { display:flex; align-items:center; gap:.45rem; border:1px solid var(--street-border); border-radius:.62rem; padding-inline-start:.78rem; background:var(--street-surface); font-variant-numeric:tabular-nums; }
.checkout-phone > span { padding-inline-end:.55rem; border-inline-end:1px solid var(--street-border); }
.checkout .checkout-phone input { border:0; background:transparent; min-height:49px; padding-inline-start:.12rem; outline:0; }
.checkout-phone:focus-within { outline:2px solid var(--street-focus); }
.checkout-fields small,.checkout-note small { margin-inline-start:.25rem; font-weight:500; color:var(--street-text-muted); }
.checkout textarea { min-height:76px; resize:vertical; }
.checkout-methods { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.75rem; }
.checkout-method { min-height:65px; display:flex; gap:.6rem; align-items:center; padding:.65rem .75rem; background:var(--street-surface); border:1px solid var(--street-border); border-radius:.65rem; }
.checkout-method .iconify { flex:none; font-size:1.28rem; }
.checkout-method strong,.checkout-method small { display:block; }
.checkout-method strong { font-size:.86rem; }
.checkout-method small { color:var(--street-text-muted); font-size:.72rem; line-height:1.35; }
.checkout-methods label { cursor:pointer; }
.checkout-methods label:hover .checkout-method { background:var(--street-surface-subtle); }
.checkout-methods input:checked + .checkout-method,.checkout-single .checkout-method { border-color:var(--street-accent-ink); background:var(--street-accent-soft); }
.checkout-methods input:focus-visible + .checkout-method { outline:2px solid var(--street-focus); outline-offset:2px; }
.checkout-single .checkout-method { width:fit-content; min-height:52px; }
.field-error { color:var(--street-error); font-size:.74rem; font-weight:650; }
.checkout-block > .field-error { margin-top:.4rem; }
.checkout-privacy { display:flex; align-items:baseline; gap:.38rem; margin-top:.65rem; color:var(--street-text-muted); font-size:.74rem; }
.checkout-privacy .iconify { flex:none; }
.checkout-legal { display:flex; flex-wrap:wrap; align-items:center; gap:0 .8rem; border-top:1px solid var(--street-border); padding-top:.2rem; }
.checkout-legal a { display:inline-flex; align-items:center; min-height:44px; color:var(--street-text); font-size:.78rem; text-decoration:underline; text-underline-offset:.2em; }
.checkout-legal a:hover { color:var(--street-accent-ink); }
.checkout-summary { border-radius:.92rem; background:var(--street-page); color:var(--street-text); padding:clamp(1rem,2.6vw,2rem); min-width:0; display:grid; gap:.8rem; scroll-margin-top:calc(var(--checkout-top) + .75rem); }
.checkout-summary[data-sticky] { position:sticky; top:calc(var(--checkout-top) + .8rem); }
.selection-heading { display:flex; justify-content:space-between; align-items:center; gap:.6rem; }
.selection-heading h2 { font:600 clamp(1.55rem,2.7vw,2.15rem)/1.08 var(--street-font-display); }
.selection-heading p,.selection-heading a { font-size:.74rem; color:var(--street-text-muted); }
.selection-heading a { display:flex; align-items:center; gap:.3rem; min-height:44px; white-space:nowrap; }
.selection-heading a:hover { text-decoration:underline; }
.selection-list { display:grid; }
.selection-list li { display:grid; grid-template-columns:3.25rem minmax(0,1fr) auto; align-items:center; gap:.65rem; padding-block:.65rem; border-bottom:1px solid var(--street-border); }
.selection-list img,.selection-image { width:100%; aspect-ratio:1; object-fit:cover; border-radius:.45rem; background:var(--street-surface-subtle); }
.selection-product { min-width:0; display:grid; gap:.15rem; overflow-wrap:anywhere; font-size:.85rem; line-height:1.35; }
.selection-product small,.selection-price del { color:var(--street-text-muted); font-size:.72rem; }
.selection-price { display:flex; flex-wrap:wrap; align-items:center; gap:.15rem .45rem; font-size:.82rem; }
.selection-price:has(del) > .street-price,.selection-savings { color:var(--street-accent-ink); }
.selection-quantity { border-radius:.35rem; background:var(--street-surface-subtle); padding:.24rem .4rem; font-size:.72rem; font-weight:750; }
.selection-toggle { min-height:44px; justify-self:start; display:flex; align-items:center; gap:.35rem; font-size:.8rem; color:var(--street-text-muted); }
.selection-toggle:hover { text-decoration:underline; }
.selection-totals { display:grid; gap:.5rem; font-size:.8rem; }
.selection-totals div { display:flex; justify-content:space-between; gap:.55rem; align-items:baseline; }
.selection-totals dd { margin:0; text-align:end; }
.selection-total { border-top:1px solid var(--street-border); padding-top:.65rem; font-size:.92rem; font-weight:750; }
.checkout-submit { display:inline-flex; align-items:center; justify-content:center; gap:.47rem; min-height:48px; padding:.55rem .75rem; text-align:center; border-radius:.62rem; background:var(--street-action); color:var(--street-on-action); font-size:.84rem; font-weight:800; transition:background .14s ease,scale .14s ease; }
.checkout-submit > .iconify { flex:none; }
.checkout-submit-mobile { display:none; }
@media(max-width:767px) {
  .checkout-submit-desktop { display:none; }
  .checkout-submit-mobile { display:inline; white-space:nowrap; }
}
.checkout-submit:hover { background:var(--street-action-hover); }
.checkout-submit:active { scale:.98; }
.checkout-submit:disabled { opacity:.65; }
.selection-help,.selection-error { font-size:.73rem; line-height:1.5; }
.selection-help { color:var(--street-text-muted); }
.selection-error { color:var(--street-error); background:var(--street-error-surface); padding:.5rem .65rem; border-radius:.35rem; }
.checkout-empty { display:grid; justify-items:center; text-align:center; padding-block:clamp(1rem,5vw,3rem); }
.checkout-empty .checkout-submit { margin-top:1rem; }
.checkout-mobile { position:fixed; z-index:var(--street-layer-sticky); inset:auto 0 0; display:flex; align-items:center; justify-content:space-between; gap:.45rem; background:var(--street-page); color:var(--street-text); padding:.5rem max(var(--street-gutter),env(safe-area-inset-left),env(safe-area-inset-right)) max(.5rem,env(safe-area-inset-bottom)); border-top:1px solid var(--street-border); }
.checkout-mobile .checkout-submit { min-height:44px; font-size:.76rem; }
.checkout-bar-enter-active,.checkout-bar-leave-active { transition:transform .18s ease, opacity .18s ease; }
.checkout-bar-enter-from,.checkout-bar-leave-to { transform:translateY(100%); opacity:0; }
.checkout-bar-leave-active { pointer-events:none; }
@media(max-width:767px) {
  .checkout-grid { grid-template-columns:minmax(0,1fr); gap:1.4rem; }
  .checkout-summary[data-sticky] { position:static; }
  .checkout-form { gap:1.05rem; }
}
@media(max-width:490px) {
  .checkout-fields { grid-template-columns:minmax(0,1fr); gap:.72rem; }
  .checkout-method { align-items:flex-start; gap:.36rem; }
  .checkout-method .iconify { font-size:1.05rem; }
  .checkout-methods { gap:.45rem; }
}
@media(prefers-reduced-motion:reduce) {
  .checkout-bar-enter-active,.checkout-bar-leave-active,.checkout-submit { transition:none; }
  .checkout-submit:active { scale:1; }
}
</style>
