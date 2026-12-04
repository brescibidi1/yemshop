<script setup lang="ts">
import { productMedia } from '~~/shared/product-media'
import type { MediaEntry, ProductMediaEditor } from '~/composables/useProductMedia'

const props = defineProps<{ media: ProductMediaEditor; desktop: boolean; disabled: boolean }>()
const emit = defineEmits<{ retry: [] }>()
const { t } = useI18n()
const { images, cover, busy, message, add, remove, reorder } = props.media
const gallery = useTemplateRef<HTMLInputElement>('gallery')
const camera = useTemplateRef<HTMLInputElement>('camera')
const selectedId = ref('')
const dragId = ref('')
const anchor = shallowRef<HTMLElement | null>(null)
const layer = ref<'add' | 'view' | 'remove'>('add')
const open = ref(false)
const layerId = useId()
const selected = computed(() => images.value.find(item => item.id === selectedId.value) ?? images.value[0])
const position = computed(() => images.value.findIndex(item => item.id === selected.value?.id))
const canEdit = computed(() => !props.disabled && !busy.value)

function show(mode: typeof layer.value, event: MouseEvent) {
  layer.value = mode
  anchor.value = event.currentTarget as HTMLElement
  open.value = true
}

function choose(event: MouseEvent) {
  if (props.desktop) gallery.value?.click()
  else show('add', event)
}

async function picked(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  if (!files.length) return
  open.value = false
  const previous = images.value.length
  await add(files)
  selectedId.value = images.value[previous]?.id ?? selectedId.value
}

function removeSelected() {
  if (!selected.value) return
  remove(selected.value.id)
  open.value = false
}

function requestRemove(event: MouseEvent) {
  if (selected.value?.status === 'saved') show('remove', event)
  else removeSelected()
}

function drop(index: number) {
  if (canEdit.value) reorder(dragId.value, index)
  dragId.value = ''
}

function useCover(item: MediaEntry) {
  if (canEdit.value && item.url) cover.value = item.id
}
</script>

<template>
  <div class="photo-studio">
    <input ref="gallery" hidden type="file" :accept="productMedia.mime.join(',')" multiple @change="picked">
    <input ref="camera" hidden type="file" accept="image/*" capture="environment" @change="picked">
    <div class="photo-studio-toolbar">
      <span class="photo-count">{{ t('studio.native.photoCount', { count: images.length, limit: productMedia.count }) }}</span>
      <button v-if="images.length" type="button" class="workspace-button" :disabled="!canEdit || images.length >= productMedia.count" @click="choose">
        <Icon name="solar:add-square-linear" aria-hidden="true" />{{ t('media.add') }}
      </button>
    </div>

    <div v-if="!selected" class="photo-empty">
      <Icon name="solar:gallery-linear" aria-hidden="true" />
      <p>{{ t('media.empty') }}</p>
      <small>{{ t('media.formats') }}</small>
      <button type="button" class="workspace-button" :disabled="!canEdit" @click="choose"><Icon name="solar:add-square-linear" aria-hidden="true" />{{ t('media.add') }}</button>
    </div>
    <template v-else>
      <div class="photo-board">
        <div class="photo-main">
          <img v-if="selected.url" :src="selected.url" :alt="selected.name">
          <Icon v-else name="solar:gallery-linear" class="photo-placeholder" aria-hidden="true" />
          <span v-if="selected.id === cover" class="photo-cover"><Icon name="solar:star-linear" aria-hidden="true" />{{ t('media.cover') }}</span>
          <button v-if="selected.url" class="photo-zoom" type="button" :aria-label="t('media.fullscreen')" @click="show('view', $event)"><Icon name="solar:maximize-square-linear" aria-hidden="true" /></button>
        </div>
        <ul class="photo-thumbnails" :aria-label="t('media.photos')">
          <li v-for="(item, index) in images" :key="item.id" @dragover.prevent @drop.prevent="drop(index)">
            <button type="button" :aria-label="t('media.photoNumber', { number: index + 1, state: t('media.status.' + item.status) })"
              :aria-pressed="item.id === selected.id" :draggable="desktop && canEdit"
              @dragstart="dragId = item.id; $event.dataTransfer?.setData('text/plain', item.id)" @dragend="dragId = ''"
              @click="selectedId = item.id">
              <img v-if="item.url" :src="item.url" alt="" draggable="false">
              <Icon v-else name="solar:gallery-linear" aria-hidden="true" />
              <span v-if="item.status === 'failed'" class="photo-thumbnail-status" data-error><Icon name="solar:danger-circle-bold-duotone" aria-hidden="true" /></span>
              <span v-else-if="item.id === cover" class="photo-thumbnail-status"><Icon name="solar:star-bold-duotone" aria-hidden="true" /></span>
            </button>
          </li>
        </ul>
      </div>
      <div class="photo-actions">
        <button type="button" class="workspace-button" :disabled="!canEdit || selected.id === cover || !selected.url" @click="useCover(selected)">
          <Icon name="solar:star-linear" aria-hidden="true" />{{ t('media.makeCover') }}
        </button>
        <button type="button" class="workspace-button photo-icon" :aria-label="t('media.earlier')" :disabled="!canEdit || position <= 0" @click="reorder(selected.id, position - 1)"><Icon name="solar:alt-arrow-left-linear" aria-hidden="true" /></button>
        <button type="button" class="workspace-button photo-icon" :aria-label="t('media.later')" :disabled="!canEdit || position >= images.length - 1" @click="reorder(selected.id, position + 1)"><Icon name="solar:alt-arrow-right-linear" aria-hidden="true" /></button>
        <button type="button" class="workspace-button photo-icon photo-remove" :aria-label="t('media.remove')" :disabled="!canEdit" @click="requestRemove"><Icon name="solar:trash-bin-trash-linear" aria-hidden="true" /></button>
      </div>
      <div class="photo-status" role="status">
        <strong>{{ t('media.status.' + selected.status) }}</strong>
        <progress v-if="selected.status === 'uploading'" :aria-label="t('media.status.uploading')" />
        <span v-if="selected.error">{{ t('media.' + selected.error) }}</span>
      </div>
    </template>
    <div v-if="message" class="photo-feedback">
      <div class="studio-feedback" data-error role="alert"><Icon name="solar:danger-circle-bold-duotone" aria-hidden="true" />{{ t('media.' + message) }}</div>
      <button v-if="['galleryIncomplete', 'galleryFailed'].includes(message) && images.every(item => item.path || item.blob)"
        type="button" class="workspace-button" :disabled="!canEdit" @click="emit('retry')">{{ t('media.retry') }}</button>
    </div>

    <AdminWorkspaceLayer v-model="open" v-model:anchor="anchor" :label="layerId" :desktop="false" :above="false" :center="desktop"
      variant="filters" appearance="shell" class="studio-layer workspace-shell-layer photo-layer" :data-photo-layer="layer"
      :title="t(layer === 'remove' ? 'media.remove' : 'studio.sections.photo')">
      <div v-if="layer === 'add'" class="photo-source">
        <button type="button" class="workspace-button" @click="camera?.click()"><Icon name="solar:camera-linear" aria-hidden="true" />{{ t('media.camera') }}</button>
        <button type="button" class="workspace-button" @click="gallery?.click()"><Icon name="solar:gallery-linear" aria-hidden="true" />{{ t('media.library') }}</button>
      </div>
      <p v-else-if="layer === 'remove'">{{ t('media.removeConfirm') }}</p>
      <img v-else-if="selected?.url" class="photo-full" :src="selected.url" :alt="selected.name">
      <template v-if="layer === 'remove'" #footer>
        <button type="button" class="workspace-button" @click="open = false">{{ t('inventory.cancel') }}</button>
        <button type="button" class="workspace-button studio-dialog-primary" @click="removeSelected">{{ t('media.remove') }}</button>
      </template>
    </AdminWorkspaceLayer>
  </div>
</template>

<style src="~/assets/css/product-photo-studio.css"></style>
