import { productMedia, studioImageUrl, type GalleryResult, type StudioImage } from '~~/shared/product-media'
import type { StudioProduct } from '~~/shared/product-studio'
import { optimizeProductImage } from '~/utils/optimizeProductImage'

export interface MediaEntry {
  id: string
  name: string
  url: string
  error?: string
  status: 'selected' | 'optimizing' | 'queued' | 'uploading' | 'uploaded' | 'saved' | 'failed'
  original?: File
  blob?: Blob
  path?: string
}

export function useProductMedia(product: Ref<StudioProduct | null>) {
  const images = ref<MediaEntry[]>([])
  const cover = ref<string | null>(null)
  const saving = ref(false)
  const optimizing = ref(false)
  const message = ref('')
  let dead = false
  const baseline = ref(JSON.stringify([null]))
  const signature = () => JSON.stringify([cover.value, ...images.value.map(item => item.id)])
  const dirty = computed(() => signature() !== baseline.value)
  const coverImage = computed(() => images.value.find(item => item.id === cover.value))
  const busy = computed(() => saving.value || optimizing.value)

  function hydrate(rows: StudioImage[], productId: string) {
    for (const item of images.value) release(item)
    images.value = [...rows].sort((a,b) => a.sort_order - b.sort_order).map(row => ({
      id: row.id, name: row.alt_text, path: row.asset_path, status: 'saved',
      url: studioImageUrl(row, productId),
    }))
    cover.value = rows.find(row => row.is_primary)?.id ?? images.value[0]?.id ?? null
    baseline.value = signature()
  }

  watch(product, item => {
    if (item && !dirty.value && !busy.value) hydrate(item.product_images, item.id)
  }, { immediate: true })

  function release(item: MediaEntry) {
    if (item.url.startsWith('blob:')) URL.revokeObjectURL(item.url)
  }

  async function optimize(item: MediaEntry) {
    if (!item.original) return
    item.status = 'optimizing'
    item.error = undefined
    try {
      const blob = await optimizeProductImage(item.original)
      if (dead) return
      item.blob = blob
      item.url = URL.createObjectURL(blob)
      item.status = 'queued'
    } catch (cause) {
      item.status = 'failed'
      item.error = cause instanceof Error && cause.message === 'imageTooLarge' ? 'imageTooLarge' : 'invalidMedia'
    }
  }

  async function add(files: FileList | File[]) {
    if (busy.value) return
    message.value = ''
    const count = Math.max(0, productMedia.count - images.value.length)
    const additions = Array.from(files).filter(file => !images.value.some(item =>
      item.original?.name === file.name && item.original?.size === file.size && item.original?.lastModified === file.lastModified))
    if (additions.length > count) message.value = 'imageLimit'
    const queued: MediaEntry[] = additions.slice(0, count).map(original => ({
      id: crypto.randomUUID(), name: original.name, original, status: 'selected', url: '',
    }))
    images.value.push(...queued)
    optimizing.value = true
    try {
      for (const entry of queued) {
        if (dead) break
        const item = images.value.find(candidate => candidate.id === entry.id)!
        await optimize(item)
        if (item.url) cover.value ??= item.id
      }
    } finally {
      optimizing.value = false
    }
  }

  function remove(id: string) {
    if (busy.value) return
    const index = images.value.findIndex(item => item.id === id)
    if (index < 0) return
    const [removed] = images.value.splice(index, 1)
    if (removed) release(removed)
    if (id === cover.value) cover.value = images.value.find(item => item.url)?.id ?? null
    message.value = ''
  }

  function reorder(id: string, to: number) {
    const from = images.value.findIndex(item => item.id === id)
    if (busy.value || from < 0 || to < 0 || to >= images.value.length || from === to) return
    const [item] = images.value.splice(from, 1)
    if (item) images.value.splice(to, 0, item)
  }

  async function persist(item: StudioProduct) {
    saving.value = true
    message.value = ''
    try {
      for (const image of images.value) {
        if (image.path || !image.blob) continue
        image.status = 'uploading'
        image.error = undefined
        try {
          const result = await $fetch<{ path: string }>('/api/admin/product-media/upload', {
            method: 'POST', query: { product: item.id, image: image.id },
            headers: { 'Content-Type': 'application/octet-stream' }, body: image.blob,
          })
          image.path = result.path
          image.status = 'uploaded'
        } catch (cause) {
          const key = studioIssueMedia(cause, 'uploadFailed')
          image.status = 'failed'
          image.error = key
        }
      }
      if (images.value.some(image => !image.path)) {
        message.value = 'galleryIncomplete'
        return false
      }
      const result = await $fetch<GalleryResult>('/api/admin/product-media/gallery', {
        method: 'POST', body: {
          product: item.id, version: item.updated_at, cover: cover.value,
          images: images.value.map(image => ({ id: image.id, path: image.path })),
        },
      })
      hydrate(result.images, item.id)
      product.value = { ...item, product_images: result.images, updated_at: result.version }
      clearNuxtData('admin-inventory')
      return true
    } catch (cause) {
      message.value = studioIssueMedia(cause, 'galleryFailed')
      return false
    } finally {
      saving.value = false
    }
  }

  onUnmounted(() => {
    dead = true
    images.value.forEach(release)
  })
  return { images, cover, coverImage, busy, saving, dirty, message, add, remove, reorder, persist }
}

function studioIssueMedia(cause: unknown, fallback: string) {
  const key = (cause as { data?: { statusMessage?: string } } | null)?.data?.statusMessage
  return key && ['invalidMedia', 'imageTooLarge', 'galleryConflict', 'uploadFailed'].includes(key) ? key : fallback
}

export type ProductMediaEditor = ReturnType<typeof useProductMedia>
