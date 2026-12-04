<script setup lang="ts">
import type { gsap } from 'gsap'
import { streetMotion } from '~/data/street-motion'

interface SelectOption {
  value: string
  label: string
  description?: string
  icon?: string
  disabled?: boolean
}

const props = defineProps<{
  label: string
  options: ReadonlyArray<SelectOption>
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
  searchable?: boolean
  name?: string
  appearance?: 'catalog' | 'workspace' | 'native'
  hideLabel?: boolean
  displayLabel?: string
}>()
const value = defineModel<string>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const id = useId()
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const panel = useTemplateRef<HTMLElement>('panel')
const search = useTemplateRef<HTMLInputElement>('search')
const open = ref(false)
const query = ref('')
const active = ref<string>()
const description = computed(() => props.error || props.hint)
const selected = computed(() => props.options.find(option => option.value === value.value))
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const filtered = computed(() => props.options.filter(option => fold(option.label + ' ' + (option.description ?? '')).includes(fold(query.value))))
const enabled = computed(() => filtered.value.filter(option => !option.disabled))
const optionId = (option: string) => id + '-option-' + encodeURIComponent(option)
const activeId = computed(() => open.value && active.value !== undefined ? optionId(active.value) : undefined)
let context: gsap.Context | undefined
let transition: gsap.core.Timeline | undefined

function positionPanel() {
  const button = trigger.value
  const element = panel.value
  if (!button || !element || !open.value) return

  const bounds = button.getBoundingClientRect()
  const viewport = window.visualViewport
  const viewportTop = viewport?.offsetTop ?? 0
  const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight)
  const gap = 8
  const below = viewportBottom - Math.max(bounds.bottom, viewportTop) - gap * 2
  const above = Math.min(bounds.top, viewportBottom) - viewportTop - gap * 2
  let preferredWidth = Math.max(bounds.width, 224)
  if (props.appearance === 'catalog' || props.appearance === 'native') {
    element.style.width = 'max-content'
    const allowance = props.appearance === 'native' ? 76 : 32
    preferredWidth = Math.max(bounds.width, Math.min(element.offsetWidth, bounds.width + allowance))
  }
  const width = Math.min(preferredWidth, document.documentElement.clientWidth - gap * 2)

  element.style.width = width + 'px'
  const listHeight = element.querySelector('.select-options')?.scrollHeight ?? 0
  const contentHeight = element.querySelector('.select-search')?.clientHeight ?? 0
  const emptyHeight = element.querySelector('.select-empty')?.clientHeight ?? 0
  const desired = Math.min(320, listHeight + contentHeight + emptyHeight + 10)
  const flip = below < desired && above > below
  const viewportLeft = viewport?.offsetLeft ?? 0
  const viewportRight = viewportLeft + (viewport?.width ?? document.documentElement.clientWidth)
  const parent = props.appearance === 'workspace'
    ? button.closest('.workspace-popover[data-variant=filters]')?.getBoundingClientRect() : undefined
  const side = parent && (viewportRight-parent.right >= width+gap*2 ? parent.right+gap
    : parent.left-viewportLeft >= width+gap*2 ? parent.left-width-gap : undefined)
  if (side !== undefined) {
    element.style.left = side+'px'
    element.style.maxHeight = Math.max(0,Math.min(320,viewportBottom-viewportTop-gap*2))+'px'
    element.style.top = Math.max(viewportTop+gap,Math.min(bounds.top,viewportBottom-element.offsetHeight-gap))+'px'
    element.dataset.side = 'below'
    return
  }
  element.style.left = Math.max(viewportLeft+gap, Math.min(props.appearance === 'catalog' ? bounds.right - width : bounds.left, viewportRight - width - gap)) + 'px'
  element.style.maxHeight = Math.max(0, Math.min(320, flip ? above : below)) + 'px'
  const top = flip ? bounds.top - gap - element.offsetHeight : bounds.bottom + gap
  element.style.top = Math.max(viewportTop + gap, Math.min(top, viewportBottom - element.offsetHeight - gap)) + 'px'
  element.dataset.side = flip ? 'above' : 'below'
}

async function show(fromEnd = false) {
  const element = panel.value
  if (props.disabled || open.value || !element) return

  query.value = ''
  open.value = true
  active.value = enabled.value.find(option => option.value === value.value)?.value
    ?? (fromEnd ? enabled.value.at(-1)?.value : enabled.value[0]?.value)
  if (!element.matches(':popover-open')) {
    if (props.appearance === 'workspace') element.showPopover({source:trigger.value ?? undefined})
    else element.showPopover()
  }
  positionPanel()
  transition?.timeScale(1).play()

  await nextTick()
  if (!open.value) return
  search.value?.focus({ preventScroll: true })
  positionPanel()
  revealActive()
}

function hide(restoreFocus = false) {
  if (!open.value) return
  open.value = false
  if (restoreFocus) trigger.value?.focus({ preventScroll: true })
  if (transition && transition.progress() > 0) transition.timeScale(1.35).reverse()
  else panel.value?.hidePopover()
}

function choose(option: SelectOption) {
  if (option.disabled || !open.value) return
  value.value = option.value
  hide(true)
}

function revealActive() {
  if (activeId.value) document.getElementById(activeId.value)?.scrollIntoView({ block: 'nearest' })
}

function move(key: string) {
  const options = enabled.value
  const current = options.findIndex(option => option.value === active.value)
  const index = key === 'Home' ? 0 : key === 'End' ? options.length - 1
    : key === 'ArrowDown' ? Math.min(current + 1, options.length - 1)
    : current < 0 ? options.length - 1 : Math.max(0, current - 1)
  active.value = options[index]?.value
  revealActive()
}

function onKeydown(event: KeyboardEvent) {
  const isSearch = event.target === search.value
  switch (event.key) {
    case 'Escape':
      if (open.value) {
        event.preventDefault()
        event.stopPropagation()
        hide(true)
      }
      break
    case 'Tab':
      if (open.value) hide(true)
      break
    case 'ArrowUp':
    case 'ArrowDown':
    case 'Home':
    case 'End':
      if (isSearch && ['Home', 'End'].includes(event.key)) return
      event.preventDefault()
      if (open.value) move(event.key)
      else void show(event.key === 'ArrowUp' || event.key === 'End')
      break
    case 'Enter':
    case ' ':
      if (isSearch && event.key === ' ') return
      event.preventDefault()
      if (!open.value) void show()
      else {
        const option = enabled.value.find(item => item.value === active.value)
        if (option) choose(option)
      }
      break
  }
}

function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !root.value?.contains(event.relatedTarget)) hide()
}

watch(enabled, options => {
  if (!options.some(option => option.value === active.value)) active.value = options[0]?.value
  positionPanel()
}, { flush: 'post' })
watch(() => props.disabled, disabled => { if (disabled) hide() })

onMounted(() => {
  const element = panel.value
  const container = root.value
  if (!element || !container) return

  const listeners = new AbortController()
  const signal = listeners.signal
  document.addEventListener('pointerdown', event => {
    if (event.target instanceof Node && !container.contains(event.target)) hide()
  }, { signal })
  window.addEventListener('resize', positionPanel, { signal })
  window.addEventListener('scroll', event => {
    if (!(event.target instanceof Node) || !element.contains(event.target)) positionPanel()
  }, { capture: true, passive: true, signal })
  window.visualViewport?.addEventListener('resize', positionPanel, { signal })
  window.visualViewport?.addEventListener('scroll', positionPanel, { signal })

  context = $gsap.context(() => {
    const media = $gsap.matchMedia(container)
    media.add('(prefers-reduced-motion: no-preference)', () => {
      transition = $gsap.timeline({
        paused: true,
        onReverseComplete: () => { if (!open.value) element.hidePopover() },
      }).fromTo(element, { opacity: 0, scale: .98, ...(props.appearance === 'catalog' ? { y: -4 } : {}) }, {
        opacity: 1, scale: 1, duration: props.appearance === 'catalog' ? .17 : streetMotion.duration.micro,
        ...(props.appearance === 'catalog' ? { y: 0 } : {}),
        ease: streetMotion.ease.standard, immediateRender: false,
      })
      const chevron = container.querySelector('.select-chevron')
      if (props.appearance === 'catalog' && chevron) {
        transition.fromTo(chevron, { rotation: 0 }, { rotation: 180, duration: .17, immediateRender: false }, 0)
      }
      if (open.value) transition.progress(1)
      return () => {
        transition = undefined
        if (!open.value) element.hidePopover()
      }
    })
    return () => {
      media.revert()
      listeners.abort()
    }
  }, container)
})

onUnmounted(() => context?.revert())
</script>

<template>
  <div ref="root" class="street-field" :data-appearance="appearance" @keydown="onKeydown" @focusout="onFocusOut">
    <label :id="id + '-label'" class="street-label" :class="{ 'sr-only': hideLabel }" :for="id">{{ label }}</label>
    <input v-if="name" type="hidden" :name="name" :value="value" :disabled="disabled">
    <button
      :id="id"
      ref="trigger"
      class="street-control select-trigger"
      type="button"
      :role="searchable ? undefined : 'combobox'"
      aria-haspopup="listbox"
      :disabled="disabled"
      :aria-expanded="open"
      :aria-controls="id + '-list'"
      :aria-labelledby="id + '-label'"
      :aria-describedby="description ? id + '-message' : undefined"
      :aria-activedescendant="searchable ? undefined : activeId"
      :aria-invalid="error ? true : undefined"
      :data-invalid="error ? '' : undefined"
      :data-disabled="disabled ? '' : undefined"
      @click="open ? hide(true) : show()"
    >
      <Icon v-if="selected?.icon" :name="selected.icon" class="street-icon" aria-hidden="true" />
      <span :class="{ 'street-muted': !selected && !disabled }">{{ displayLabel ?? selected?.label ?? placeholder ?? t('foundation.select.placeholder') }}</span>
      <Icon :name="appearance === 'native' ? (open ? 'solar:alt-arrow-up-linear' : 'solar:alt-arrow-down-linear')
        : (open && appearance !== 'catalog' ? 'ph:caret-up' : 'ph:caret-down')" class="street-icon select-chevron" aria-hidden="true" />
    </button>
    <p v-if="description" :id="id + '-message'" class="street-field-message" :data-invalid="error ? '' : undefined">{{ description }}</p>

    <div ref="panel" class="select-panel" popover="manual" :inert="!open">
      <div v-if="searchable" class="select-search">
        <Icon :name="appearance === 'native' ? 'solar:magnifier-linear' : 'ph:magnifying-glass'" class="street-icon" aria-hidden="true" />
        <input
          ref="search"
          v-model="query"
          type="text"
          role="combobox"
          autocomplete="off"
          aria-autocomplete="list"
          :aria-expanded="open"
          :aria-controls="id + '-list'"
          :aria-activedescendant="activeId"
          :aria-label="t('foundation.select.search')"
          :placeholder="t('foundation.select.search')"
        >
      </div>
      <ul :id="id + '-list'" class="select-options" role="listbox" :aria-labelledby="id + '-label'">
        <li
          v-for="option in filtered"
          :id="optionId(option.value)"
          :key="option.value"
          role="option"
          :aria-selected="value === option.value"
          :aria-disabled="option.disabled || undefined"
          :data-active="active === option.value || undefined"
          @pointermove="!option.disabled && (active = option.value)"
          @mousedown.prevent
          @click="choose(option)"
        >
          <Icon v-if="option.icon" :name="option.icon" class="street-icon" aria-hidden="true" />
          <span class="option-copy"><strong>{{ option.label }}</strong><span v-if="option.description">{{ option.description }}</span></span>
          <Icon v-if="value === option.value" :name="appearance === 'native' ? 'solar:check-circle-bold-duotone' : 'ph:check-bold'" class="street-icon selected-check" aria-hidden="true" />
        </li>
      </ul>
      <p v-if="!filtered.length" class="select-empty" role="status">{{ t('foundation.select.empty') }}</p>
    </div>
  </div>
</template>

<style scoped>
.select-trigger { width:100%; text-align:start; font-weight:650; background:var(--street-page); border-radius:12px; }
.select-trigger > span { min-width: 0; overflow-wrap: anywhere; }
.select-chevron { margin-inline-start: auto; }
.select-panel {
  position: fixed;
  inset: auto;
  margin: 0;
  overflow: hidden;
  padding: var(--street-space-1);
  border: var(--street-line) solid var(--street-border);
  border-radius: var(--street-radius-media);
  background: var(--street-surface);
  color: var(--street-text);
  box-shadow: var(--street-shadow-overlay);
  transform-origin: top center;
}
.select-panel[data-side="above"] { transform-origin: bottom center; }
.select-panel:popover-open { display: flex; flex-direction: column; }
.select-search { display: flex; align-items: center; gap: var(--street-space-2); padding-inline: var(--street-space-3); border-bottom: var(--street-line) solid var(--street-border); }
.select-search:focus-within { border-color: var(--street-focus); }
.select-search input { min-width: 0; width: 100%; min-height: var(--street-control-height); outline: 0; }
.select-search input::placeholder { color: var(--street-text-muted); }
.select-options { overflow: auto; overscroll-behavior: contain; }
.select-options li {
  display: flex;
  align-items: center;
  gap: var(--street-space-2);
  min-height: 44px;
  padding: var(--street-space-1) var(--street-space-3);
  border-radius: var(--street-radius);
  cursor: pointer;
}
.select-options li[data-active] { background: var(--street-surface-subtle); }
.select-options li[aria-selected="true"] { color:var(--street-accent-ink); background:var(--street-accent-soft); }
.select-options li[aria-disabled="true"] { color: var(--street-text-muted); cursor: not-allowed; }
.option-copy { display: grid; min-width: 0; overflow-wrap: anywhere; }
.option-copy strong { font-size: var(--street-type-label); font-weight: 700; }
.option-copy > span, .select-empty { color: var(--street-text-muted); font-size: var(--street-type-small); }
.selected-check { margin-inline-start: auto; }
.select-empty { padding: var(--street-space-3); }
[data-appearance=catalog] > label { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
[data-appearance=catalog] .select-trigger { min-height:44px; padding:.32rem .65rem; gap:.4rem; border:0; border-radius:.6rem; background:var(--street-surface-subtle); font:750 .8rem/1.2 var(--street-font-body); }
[data-appearance=catalog] .select-trigger:focus-within { box-shadow:none; }
[data-appearance=catalog] .select-trigger:focus-visible { outline:2px solid var(--street-focus); outline-offset:2px; }
@media (min-width:740px) { [data-appearance=catalog] .select-trigger { width:12rem; padding-inline:.8rem; } }
[data-appearance=catalog] .select-trigger:is(:hover,[aria-expanded=true]) { background:var(--street-accent-soft); }
[data-appearance=catalog] .select-chevron { width:.85rem; height:.85rem; color:var(--street-accent-ink); }
[data-appearance=catalog] .select-panel { padding:.34rem; border:1px solid #464046; border-radius:.75rem; background:var(--street-black); color:var(--street-cream); box-shadow:0 8px 24px #0c0c0d26; }
[data-appearance=catalog] .select-options { scrollbar-width:thin; scrollbar-color:#716763 transparent; }
[data-appearance=catalog] .select-options li { min-height:40px; padding-inline:.65rem; border-radius:.4rem; }
[data-appearance=catalog] .select-options li[data-active] { background:#2a2a2e; }
[data-appearance=catalog] .select-options li[aria-selected=true] { background:#452318; color:#ff9b65; }
[data-appearance=catalog] .select-options li[aria-disabled=true] { color:#b1a8a1; }
[data-appearance=catalog] .select-options li:active:not([aria-disabled=true]) { background:var(--street-accent); color:var(--street-black); }
@media(pointer:coarse) { [data-appearance=catalog] .select-options li { min-height:44px; } }
@media(prefers-reduced-motion:reduce) { [data-appearance=catalog] [aria-expanded=true] .select-chevron { rotate:180deg; } }
</style>

