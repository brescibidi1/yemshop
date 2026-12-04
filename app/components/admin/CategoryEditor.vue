<script setup lang="ts">
import type { gsap } from 'gsap'
import { categoryDescriptionLimit, categoryHref, categoryNameLimit, type AdminCategory } from '~~/shared/category'
import { productMedia } from '~~/shared/product-media'
import { studioSlug, studioSlugPattern } from '~~/shared/product-studio'
import { optimizeProductImage } from '~/utils/optimizeProductImage'

const props = defineProps<{ category: AdminCategory | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const { t } = useI18n()
const { $gsap } = useNuxtApp()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const panel = useTemplateRef<HTMLElement>('panel')
const nameField = useTemplateRef<HTMLInputElement>('nameField')
const name = ref(props.category?.name ?? '')
const description = ref(props.category?.description ?? '')
const slug = ref(props.category?.slug ?? '')
const visible = ref(props.category?.visible ?? false)
const file = shallowRef<File | null>(null)
const localImage = ref('')
const removed = ref(false)
const busy = ref(false)
const preparingPhoto = ref(false)
const failure = ref('')
const confirm = ref<'discard' | 'hide' | ''>('')
const manualAddress = ref(false)
let motion: gsap.Context | undefined

const address = computed(() => props.category || manualAddress.value ? slug.value : studioSlug(name.value))
const preview = computed(() => localImage.value || (removed.value ? '' : props.category?.image ?? ''))
const dirty = computed(() => name.value !== (props.category?.name ?? '')
  || description.value !== (props.category?.description ?? '') || !!file.value || removed.value
  || visible.value !== (props.category?.visible ?? false) || (manualAddress.value && slug.value !== (props.category?.slug ?? '')))
const title = computed(() => t(props.category ? 'nativeCategories.editTitle' : 'nativeCategories.new'))

async function setFile(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.item(0)
  input.value = ''
  if (!selected || busy.value || preparingPhoto.value) return
  let photo = selected
  if (selected.size > productMedia.uploadBytes) {
    preparingPhoto.value = true
    failure.value = ''
    try {
      const optimized = await optimizeProductImage(selected)
      photo = new File([optimized], 'categorie.webp', { type: 'image/webp' })
    } catch (error) {
      failure.value = (error as Error).message === 'imageTooLarge' ? 'imageTooLarge' : 'invalidMedia'
      return
    } finally {
      preparingPhoto.value = false
    }
  }
  if (localImage.value) URL.revokeObjectURL(localImage.value)
  file.value = photo
  localImage.value = URL.createObjectURL(photo)
  removed.value = false
  failure.value = ''
}

function removeImage() {
  if (localImage.value) URL.revokeObjectURL(localImage.value)
  localImage.value = ''
  file.value = null
  removed.value = !!props.category?.image
}

function close() {
  if (busy.value || preparingPhoto.value) return
  if (dirty.value) confirm.value = 'discard'
  else emit('close')
}

function editAddress() {
  slug.value = address.value
  manualAddress.value = true
}

async function save() {
  if (busy.value || preparingPhoto.value) return
  if (!name.value.trim() || !studioSlugPattern.test(address.value)) {
    failure.value = 'invalidCategory'
    return
  }
  if (props.category?.visible && !visible.value && confirm.value !== 'hide') {
    confirm.value = 'hide'
    return
  }
  confirm.value = ''
  failure.value = ''
  busy.value = true
  const form = new FormData()
  if (props.category) {
    form.set('id', props.category.id)
    form.set('version', props.category.updatedAt)
  }
  form.set('name', name.value)
  form.set('description', description.value)
  form.set('visible', String(visible.value))
  form.set('slug', address.value)
  form.set('imageAction', file.value ? 'replace' : removed.value ? 'remove' : 'keep')
  if (file.value) form.set('image', file.value)
  try {
    await $fetch('/api/admin/categories', { method: 'POST', body: form })
    emit('saved')
  } catch (error) {
    const status = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    failure.value = ['invalidCategory', 'duplicateCategory', 'categoryChanged', 'imageTooLarge', 'invalidMedia', 'uploadFailed'].includes(status ?? '') ? status! : 'categoryFailed'
  } finally {
    busy.value = false
  }
}

function preventNavigation(event: BeforeUnloadEvent) {
  if (dirty.value || busy.value || preparingPhoto.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}

onBeforeRouteLeave(() => {
  if (!dirty.value && !busy.value && !preparingPhoto.value) return true
  close()
  return false
})

function fitEditor() {
  const viewport = window.visualViewport
  if (!viewport || !dialog.value) return
  dialog.value.style.setProperty('--category-viewport-top', viewport.offsetTop + 'px')
  dialog.value.style.setProperty('--category-viewport-height', viewport.height + 'px')
}

onMounted(() => {
  const element = dialog.value
  if (!element) return
  element.showModal()
  fitEditor()
  window.visualViewport?.addEventListener('resize', fitEditor)
  window.visualViewport?.addEventListener('scroll', fitEditor)
  window.addEventListener('beforeunload', preventNavigation)
  if (window.matchMedia('(min-width: 901px)').matches) nameField.value?.focus({ preventScroll: true })
  if (!$gsap || !panel.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motion = $gsap.context(() => {
    const desktop = matchMedia('(min-width: 901px)').matches
    $gsap.from(panel.value, { x: desktop ? 28 : 0, y: desktop ? 0 : 22, opacity: .82, duration: .25, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, panel.value)
})

onBeforeUnmount(() => dialog.value?.close())
onUnmounted(() => {
  window.removeEventListener('beforeunload', preventNavigation)
  window.visualViewport?.removeEventListener('resize', fitEditor)
  window.visualViewport?.removeEventListener('scroll', fitEditor)
  if (localImage.value) URL.revokeObjectURL(localImage.value)
  motion?.revert()
})
</script>

<template>
  <dialog ref="dialog" class="category-editor" aria-labelledby="category-editor-title" @cancel.prevent="close" @click.self="close">
    <div ref="panel" class="category-editor-panel">
      <header class="category-editor-head">
        <div>
          <h2 id="category-editor-title">{{ title }}</h2>
          <p>{{ t('nativeCategories.editorIntro') }}</p>
        </div>
        <button type="button" class="category-icon-control" :aria-label="t('foundation.controls.close')" :disabled="busy || preparingPhoto" autofocus @click="close">
          <Icon name="solar:close-circle-linear" mode="svg" aria-hidden="true" />
        </button>
      </header>

      <form class="category-editor-form" @submit.prevent="save">
        <div class="category-editor-body">
          <fieldset :disabled="busy" class="category-editor-fields">
            <label class="category-field">
              <span>{{ t('nativeCategories.name') }}</span>
              <input ref="nameField" v-model="name" required :maxlength="categoryNameLimit" autocomplete="off">
            </label>
            <label class="category-field">
              <span>{{ t('nativeCategories.description') }}</span>
              <textarea v-model="description" :maxlength="categoryDescriptionLimit" rows="3" />
            </label>
            <fieldset class="category-media" :disabled="preparingPhoto">
              <legend>{{ t('nativeCategories.photo') }}</legend>
              <div class="category-editor-preview">
                <img v-if="preview" :src="preview" alt="">
                <div v-else><Icon name="solar:gallery-linear" mode="svg" aria-hidden="true" />{{ t('nativeCategories.noPhoto') }}</div>
              </div>
              <p v-if="preparingPhoto" class="category-confirm-copy" role="status">{{ t('nativeCategories.preparingPhoto') }}</p>
              <div class="category-media-actions">
                <label class="category-secondary category-file">
                  <Icon name="solar:gallery-linear" mode="svg" aria-hidden="true" />
                  {{ t(preview ? 'nativeCategories.replace' : 'nativeCategories.choose') }}
                  <input type="file" accept="image/jpeg,image/png,image/webp" @change="setFile">
                </label>
                <label class="category-secondary category-file category-camera">
                  <Icon name="solar:camera-linear" mode="svg" aria-hidden="true" />
                  {{ t('nativeCategories.camera') }}
                  <input type="file" accept="image/*" capture="environment" @change="setFile">
                </label>
                <button v-if="preview" type="button" class="category-small-text" @click="removeImage">{{ t('nativeCategories.removePhoto') }}</button>
              </div>
            </fieldset>
            <label class="category-visibility">
              <span><strong>{{ t('nativeCategories.visibleLabel') }}</strong><small>{{ t('nativeCategories.visibilityHelp') }}</small></span>
              <span class="category-toggle"><input v-model="visible" type="checkbox" role="switch"><i aria-hidden="true" /></span>
            </label>
            <div class="category-address">
              <div><strong>{{ t('nativeCategories.address') }}</strong><button v-if="!manualAddress" type="button" class="category-small-text" @click="editAddress">{{ t('nativeCategories.editAddress') }}</button></div>
              <label v-if="manualAddress" class="category-field">
                <span class="sr-only">{{ t('nativeCategories.address') }}</span>
                <input v-model="slug" autocomplete="off" autocapitalize="none" spellcheck="false" dir="ltr" :maxlength="180">
                <small>{{ t('nativeCategories.addressHelp') }}</small>
              </label>
              <code v-else>{{ categoryHref({ slug: address }) }}</code>
            </div>
          </fieldset>
        </div>

        <footer class="category-editor-footer">
          <p v-if="failure" role="alert" class="category-error">{{ t('nativeCategories.errors.' + failure) }}</p>
          <template v-if="confirm">
            <p role="alert" class="category-confirm-copy">{{ t(confirm === 'hide' ? 'nativeCategories.hideCopy' : 'nativeCategories.discardCopy') }}</p>
            <div class="category-editor-actions">
              <button type="button" class="category-secondary" @click="confirm = ''">{{ t('nativeCategories.continue') }}</button>
              <button v-if="confirm === 'discard'" type="button" class="category-danger" @click="emit('close')">{{ t('nativeCategories.discard') }}</button>
              <button v-else type="submit" class="category-primary">{{ t('nativeCategories.hideAndSave') }}</button>
            </div>
          </template>
          <div v-else class="category-editor-actions">
            <button type="button" class="category-secondary" :disabled="busy || preparingPhoto" @click="close">{{ t('nativeCategories.cancel') }}</button>
            <button type="submit" class="category-primary" :disabled="busy || preparingPhoto">{{ t(busy ? 'nativeCategories.saving' : 'nativeCategories.save') }}</button>
          </div>
        </footer>
      </form>
    </div>
  </dialog>
</template>
