import { Buffer } from 'node:buffer'
import { createHash, randomUUID } from 'node:crypto'
import { createError, getHeader, getRouterParam, readBody, sendStream, setResponseHeaders, type H3Event } from 'h3'
import { inventoryId } from '~~/shared/admin-inventory'
import { categoryDescriptionLimit, categoryMediaBucket, categoryMediaPath, categoryMediaVersion, categoryNameLimit, type AdminCategory, type PublicCategory } from '~~/shared/category'
import { productMedia } from '~~/shared/product-media'
import { studioSlug, studioSlugPattern } from '~~/shared/product-studio'
import { privilegedClient } from './admin-auth'
import { studioClient, studioError } from './product-studio'
import { boundedMediaBody, optimizeCatalogImage } from './validated-image'

type Db = ReturnType<typeof privilegedClient>
type CategoryRow = {
  id: string; slug: string; name: string; description: string | null; hero_title: string | null
  hero_description: string | null; illustration_path: string | null; preview_key: string | null
  updated_at: string; is_visible: boolean; product_count?: number
}
const publicFields = 'id,slug,name,description,hero_title,hero_description,illustration_path,preview_key'

export function mapCategory(row: CategoryRow, admin = false): PublicCategory {
  const { illustration_path: path } = row
  const base = admin ? '/api/admin/categories/media/' : '/api/catalog/categories/media/'
  const image = path && categoryMediaPath.test(path) && path.startsWith(row.id + '/')
    ? base + path.slice(0, -5)
    : path && /^\/images\/[\w./-]+$/.test(path) && !path.includes('..') ? path : null
  return { id: row.id, name: row.name, slug: row.slug, description: row.description, heroTitle: row.hero_title,
    heroDescription: row.hero_description, image, previewKey: row.preview_key }
}

export async function readPublicCategories(event: H3Event) {
  setResponseHeaders(event, { 'Cache-Control': 'no-store' })
  const db = privilegedClient(event)
  const { data, error } = await db.from('categories').select(publicFields)
    .eq('is_visible', true).order('sort_order').order('name').order('id')
  if (error) throw createError({ statusCode: 503, statusMessage: 'categories_unavailable' })
  return data.map(row => mapCategory(row as CategoryRow))
}

export async function readAdminCategories(event: H3Event): Promise<AdminCategory[]> {
  const db = await studioClient(event)
  const { data, error } = await db.rpc('admin_categories')
  if (error || !Array.isArray(data)) studioError(503, 'categoryFailed')
  return (data as CategoryRow[]).map(row => ({
    ...mapCategory(row, true), visible: row.is_visible, updatedAt: row.updated_at, productCount: row.product_count ?? 0,
  }))
}

function categoryIdentity(name: unknown, input?: unknown) {
  const title = typeof name === 'string' ? name.trim() : ''
  const slug = input === undefined || input === '' ? studioSlug(title) : input
  if (!title || title.length > categoryNameLimit || typeof slug !== 'string'
    || slug.length > 180 || !studioSlugPattern.test(slug)) studioError(400, 'invalidCategory')
  return { name: title, slug }
}

function categoryWriteError(error: { code?: string } | null) {
  if (error?.code === '23505') studioError(409, 'duplicateCategory')
  if (error?.code === '23503' || error?.code === '23001') studioError(409, 'categoryHasProducts')
  if (error) studioError(503, 'categoryFailed')
}

export async function createCategory(db: Db, values: {
  name: unknown; slug?: unknown; description?: string | null; visible?: boolean; image?: string | null; id?: string
}) {
  const identity = categoryIdentity(values.name, values.slug)
  const { data, error } = await db.rpc('admin_create_category', {
    category_id: values.id ?? randomUUID(), category_name: identity.name, category_slug: identity.slug,
    category_description: values.description ?? null, category_image: values.image ?? null, category_visible: values.visible ?? false,
  })
  categoryWriteError(error)
  const row = Array.isArray(data) ? data[0] : data
  if (!row?.id) studioError(503, 'categoryFailed')
  return row as CategoryRow
}

// Paths are never accepted from the client. A fresh object is only referenced after the row write.
async function removeUnusedImage(db: Db, path: string | null) {
  if (!path || !categoryMediaPath.test(path)) return
  const { data, error } = await db.from('categories').select('id').eq('illustration_path', path).limit(1)
  if (error || data?.length) return
  const removal = await db.storage.from(categoryMediaBucket).remove([path])
  if (removal.error) console.warn('Category image cleanup pending', path)
}

export async function saveCategory(event: H3Event) {
  const db = await studioClient(event, true)
  const contentType = getHeader(event, 'content-type') ?? ''
  if (!contentType.startsWith('multipart/form-data;')) studioError(415, 'invalidCategory')
  const raw = await boundedMediaBody(event, productMedia.uploadBytes + 24 * 1024)
  let form: FormData
  try {
    form = await new Response(new Uint8Array(raw), { headers: { 'Content-Type': contentType } }).formData()
  } catch { studioError(400, 'invalidCategory') }
  const field = (key: string) => form.get(key)
  const categoryId = field('id')
  if (categoryId !== null && (typeof categoryId !== 'string' || !inventoryId.test(categoryId))) studioError(400, 'invalidCategory')
  const id = categoryId ?? randomUUID()
  const version = field('version')
  const description = field('description')
  const visible = field('visible')
  const imageAction = field('imageAction')
  const file = field('image')
  if (typeof description !== 'string' || description.length > categoryDescriptionLimit
    || (visible !== 'true' && visible !== 'false') || !['keep','replace','remove'].includes(String(imageAction))
    || (imageAction === 'replace' && (!file || typeof file === 'string'))
    || (imageAction !== 'replace' && file !== null)) studioError(400, 'invalidCategory')
  const { data: current, error: readError } = categoryId
    ? await db.from('categories').select('id,slug,updated_at,illustration_path').eq('id', id).maybeSingle()
    : { data: null, error: null }
  categoryWriteError(readError)
  if (categoryId && (!current || current.updated_at !== version)) studioError(409, 'categoryChanged')
  const identity = categoryIdentity(field('name'), field('slug') ?? current?.slug)
  let imagePath = imageAction === 'remove' ? null : current?.illustration_path ?? null
  let uploaded: string | null = null
  if (file && typeof file !== 'string') {
    if (file.size > productMedia.uploadBytes) studioError(413, 'imageTooLarge')
    const image = await optimizeCatalogImage(Buffer.from(await file.arrayBuffer()))
    uploaded = id + '/' + randomUUID() + '-' + createHash('sha256').update(image).digest('hex') + '.webp'
    const { error } = await db.storage.from(categoryMediaBucket).upload(uploaded, image, { upsert: false, contentType: 'image/webp' })
    if (error) {
      await removeUnusedImage(db, uploaded)
      studioError(503, 'uploadFailed')
    }
    imagePath = uploaded
  }
  try {
    const values = { ...identity, description: description.trim() || null, is_visible: visible === 'true', illustration_path: imagePath }
    if (current) {
      const { data, error } = await db.from('categories').update(values).eq('id', id).eq('updated_at', current.updated_at).select('id').maybeSingle()
      categoryWriteError(error)
      if (!data) studioError(409, 'categoryChanged')
    } else {
      await createCategory(db, { ...identity, id, description: values.description, image: imagePath, visible: values.is_visible })
    }
  } catch (failure) {
    // A transport failure can leave a write in flight. Retain the upload for reconciliation in that case.
    if ((failure as { statusCode?: number }).statusCode === 409) await removeUnusedImage(db, uploaded)
    else if (uploaded) console.warn('Category image awaiting write reconciliation', uploaded)
    throw failure
  }
  if (current?.illustration_path && current.illustration_path !== imagePath) await removeUnusedImage(db, current.illustration_path)
  return { id }
}

export async function changeCategory(event: H3Event) {
  const db = await studioClient(event, true)
  const body = await readBody<unknown>(event)
  if (!body || typeof body !== 'object') studioError(400, 'invalidCategory')
  const { action, ids, id, version, visible } = body as Record<string, unknown>
  if (action === 'order') {
    if (!Array.isArray(ids) || ids.length > 1000 || ids.some(item => typeof item !== 'string' || !inventoryId.test(item))) studioError(400, 'invalidCategory')
    const { data, error } = await db.rpc('admin_order_categories', { category_ids: ids })
    categoryWriteError(error)
    if (!data) studioError(409, 'categoryChanged')
  } else {
    if (typeof id !== 'string' || !inventoryId.test(id) || typeof version !== 'string' || version.length > 60) studioError(400, 'invalidCategory')
    if (action === 'delete') {
      // The existing RESTRICT foreign key is the authoritative dependency check, including concurrent product creation.
      const { data, error } = await db.from('categories').delete().eq('id', id).eq('updated_at', version).select('illustration_path').maybeSingle()
      categoryWriteError(error)
      if (!data) studioError(409, 'categoryChanged')
      await removeUnusedImage(db, data.illustration_path)
    } else if (action === 'visibility' && typeof visible === 'boolean') {
      const { data, error } = await db.from('categories').update({ is_visible: visible }).eq('id', id).eq('updated_at', version).select('id').maybeSingle()
      categoryWriteError(error)
      if (!data) studioError(409, 'categoryChanged')
    } else studioError(400, 'invalidCategory')
  }
  return { ok: true }
}

export async function serveCategoryMedia(event: H3Event, admin = false) {
  const db = admin ? await studioClient(event) : privilegedClient(event)
  const id = getRouterParam(event, 'id')
  const version = getRouterParam(event, 'version')
  if (!id || !version || !inventoryId.test(id) || !categoryMediaVersion.test(version)) studioError(404, 'invalidMedia')
  const path = id + '/' + version + '.webp'
  const query = db.from('categories').select('id').eq('id', id).eq('illustration_path', path)
  const { data, error } = await (admin ? query : query.eq('is_visible', true)).maybeSingle()
  if (error) studioError(503, 'categoryFailed')
  if (!data) studioError(404, 'invalidMedia')
  const image = await db.storage.from(categoryMediaBucket).download(path)
  if (image.error) studioError(404, 'invalidMedia')
  setResponseHeaders(event, { 'Cache-Control': admin ? 'private, no-store' : 'no-store', 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff' })
  return sendStream(event, image.data.stream())
}
