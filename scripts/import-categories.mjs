import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import sharp from 'sharp'

const [ref, mode = '--dry-run'] = process.argv.slice(2)
const base = new URL(process.env.NUXT_SUPABASE_URL ?? 'http://localhost')
if (!/^[a-z]{20}$/.test(ref ?? '') || base.origin !== 'https://' + ref + '.supabase.co'
  || !['--dry-run', '--apply'].includes(mode) || process.argv.length > 4 || !process.env.NUXT_SUPABASE_SECRET_KEY) {
  throw Error('Usage: npm run categories:import -- <project-ref> [--dry-run|--apply]. Set matching NUXT_SUPABASE_URL and NUXT_SUPABASE_SECRET_KEY.')
}
const db = createClient(base.origin, process.env.NUXT_SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const assetBucket = db.storage.from('category-media')
const locale = JSON.parse(await readFile(new URL('../i18n/locales/fr.json', import.meta.url), 'utf8'))
const sources = [
  ['sneakers', 'baskets', 'category-sneakers.webp'],
  ['heels', 'escarpins', 'category-heels.webp'],
  ['shirts', 't-shirts', 'category-tshirts.webp'],
  ['caps', 'casquettes', 'category-caps.webp'],
  ['bags', 'sacoches', 'category-bags.webp'],
  ['wallets', 'portefeuilles', 'category-wallets.webp'],
]

function stableId(value) {
  const bytes = createHash('sha256').update('sneaklab/categories/' + value).digest().subarray(0, 16)
  bytes[6] = (bytes[6] & 15) | 128
  bytes[8] = (bytes[8] & 63) | 128
  return bytes.toString('hex').replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5')
}

const { data: records, error } = await db.from('categories').select('id,slug,name,preview_key,illustration_path,is_visible,updated_at')
if (error) throw Error('Lecture des catégories impossible: ' + error.message)
const plan = []
for (const [order, [key, slug, filename]] of sources.entries()) {
  const name = locale.categories[key]
  const source = 'public/images/street-objects/homepage/' + filename
  const image = await readFile(new URL('../' + source, import.meta.url))
  const metadata = await sharp(image).metadata()
  if (metadata.format !== 'webp' || (metadata.pages ?? 1) !== 1 || image.byteLength > 2 * 1024 * 1024) {
    throw Error('Image incompatible: ' + source)
  }
  const byKey = records.find(row => row.preview_key === key)
  const bySlug = records.find(row => row.slug === slug)
  const existing = byKey ?? bySlug
  const sameName = records.find(row => row.name.trim().toLocaleLowerCase('fr') === name.toLocaleLowerCase('fr') && row.id !== existing?.id)
  const conflict = !!(byKey && bySlug && byKey.id !== bySlug.id) ||
    !!(bySlug?.preview_key && bySlug.preview_key !== key) || (!existing && !!sameName)
  const id = existing?.id ?? stableId(slug)
  const digest = createHash('sha256').update(image).digest('hex')
  const path = id + '/' + stableId(filename) + '-' + digest + '.webp'
  const upload = !existing?.illustration_path
  plan.push({ slug, name, action: conflict ? 'review' : existing ? 'reuse' : 'create', existing, id, key,
    source, path, upload, image, order, description: locale.navigation.collectionDescriptions[key] ?? null })
}
console.table(plan.map(({ slug, action, existing, path, upload, source }) => ({
  slug, action, existing: existing?.slug ?? '', visible: existing?.is_visible ?? true,
  source: upload ? source : '', destination: upload ? path : existing?.illustration_path ?? '',
})))
if (plan.some(item => item.action === 'review')) throw Error('Des correspondances doivent être vérifiées avant import.')
for (const item of mode === '--apply' ? plan : []) {
  if (item.upload) {
    const upload = await assetBucket.upload(item.path, item.image, { contentType: 'image/webp', upsert: false })
    if (upload.error) {
      const downloaded = await assetBucket.download(item.path)
      if (downloaded.error || !Buffer.from(await downloaded.data.arrayBuffer()).equals(item.image)) throw Error(upload.error.message)
    }
  }
  if (item.existing) {
    if (!item.existing.preview_key || item.upload) {
      const patch = { ...(!item.existing.preview_key && { preview_key: item.key }), ...(item.upload && { illustration_path: item.path }) }
      const result = await db.from('categories').update(patch).eq('id', item.id).eq('updated_at', item.existing.updated_at).select('id').maybeSingle()
      if (result.error || !result.data) throw Error('Catégorie modifiée pendant l’import: ' + item.slug)
    }
  } else {
    const { error } = await db.from('categories').insert({
      id: item.id, slug: item.slug, name: item.name, description: item.description, sort_order: item.order,
      preview_key: item.key, is_visible: true, illustration_path: item.path,
    })
    if (error) throw Error('Insertion impossible pour ' + item.slug + ': ' + error.message)
  }
  const { data: record, error: verifyError } = await db.from('categories').select('slug,is_visible,illustration_path').eq('id', item.id).single()
  if (verifyError || (item.upload && record.illustration_path !== item.path)) throw Error('Vérification de la catégorie impossible: ' + item.slug)
  if (record.illustration_path?.startsWith(item.id + '/')) {
    const { data: photo, error } = await assetBucket.download(record.illustration_path)
    if (error || photo.size === 0 || (item.upload && !Buffer.from(await photo.arrayBuffer()).equals(item.image))) {
      throw Error('Vérification de l’image impossible: ' + item.slug)
    }
  }
  console.log(record.slug, record.is_visible ? 'visible' : 'masquée', record.illustration_path ?? 'sans photo')
}
