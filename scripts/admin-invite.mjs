import { createHash } from 'node:crypto'
import { parseArgs } from 'node:util'
import { createClient } from '@supabase/supabase-js'

async function main() {
  const { values } = parseArgs({ options: {
    email: { type:'string' },
    'expect-url': { type:'string' },
    'retry-user': { type:'string' },
    'dry-run': { type:'boolean' },
    'show-link': { type:'boolean' },
  } })
  const email = values.email?.trim().toLowerCase()
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Indique une adresse valide avec --email.')
  }
  const api = exactOrigin(process.env.NUXT_SUPABASE_URL)
  if (api !== exactOrigin(values['expect-url'])) throw new Error('Le projet Supabase configuré diffère de --expect-url.')
  const site = exactOrigin(process.env.NUXT_ADMIN_SITE_URL)
  if (site.startsWith('http:') && !isLoopback(new URL(api))) {
    throw new Error('Le callback d’un projet hébergé doit utiliser HTTPS.')
  }
  const key = process.env.NUXT_SUPABASE_SECRET_KEY
  if (!key) throw new Error('Clé Supabase serveur absente.')
  if (!values['dry-run'] && (!values['show-link'] || !process.stdout.isTTY)) {
    throw new Error('Exécute la commande dans un terminal privé avec --show-link, ou utilise --dry-run.')
  }
  const client = createClient(api,key,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:{fetch:(input,init) => fetch(input,{...init,redirect:'error'})},
  })
  async function status() {
    const { data, error } = await client.rpc('admin_provisioning_status',{email_address:email})
    if (error || !Array.isArray(data) || data.length > 1) {
      throw new Error('Impossible de vérifier le projet, la migration ou l’état de cette identité.')
    }
    return data[0]
  }
  const existing = await status()
  const retryId = values['retry-user']
  if (existing && (existing.state === 'active' || existing.state === 'denied'
    || (existing.state === 'unassigned' && !existing.operator_created))) {
    throw new Error('Cette identité ne peut pas être invitée par cette commande.')
  }
  if (!values['dry-run'] && (existing || retryId) && (!existing || retryId !== existing.account_id)) {
    throw new Error('Reprise refusée. Vérifie l’identité puis indique son UUID exact avec --retry-user.')
  }
  if (values['dry-run']) {
    const partial = existing?.state === 'pending' && existing.password_set ? ' Mot de passe déjà enregistré.' : ''
    console.log(existing ? `État : ${existing.state}.${partial} Reprise explicite : ${existing.account_id}` : 'Le projet répond. Une nouvelle invitation peut être préparée.')
    return
  }

  let id = existing?.account_id
  if (!id) {
    // Explicit identity creation fails on duplicates. Its server-owned marker enables orphan recovery.
    const { data, error } = await client.auth.admin.createUser({
      email, email_confirm:true, app_metadata:{sneaklab_provisioning:'operator'},
    })
    id = data.user?.id
    if (error || !id) throw new Error('Création non confirmée. Vérifie l’état avec --dry-run avant de réessayer.')
  }
  const { data, error } = await client.auth.admin.generateLink({type:'magiclink',email})
  if (error || data.user?.id !== id || !data.properties?.hashed_token) {
    throw new Error('Lien non généré. Vérifie l’état puis reprends avec --retry-user.')
  }
  const token = data.properties.hashed_token
  const { data:recorded, error:recordError } = await client.rpc('record_admin_activation_link',{
    account_id:id, email_address:email, link_digest:createHash('sha256').update(token).digest('hex'),
    allow_existing:Boolean(existing),
  })
  const confirmed = await status()
  if (recordError || recorded !== true || confirmed?.account_id !== id || confirmed.state !== 'pending') {
    throw new Error('Autorisation en attente non confirmée. Aucun lien remis. Vérifie l’état avant de reprendre.')
  }
  const link = new URL('/admin/callback',site)
  link.searchParams.set('type','activation')
  link.searchParams.set('token_hash',token)
  console.log('Autorisation en attente. Transmets ce lien en privé. Sa durée maximale est d’une heure.')
  console.log(link.href)
}

function isLoopback(url) {
  return ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
}

function exactOrigin(value) {
  let url
  try { url = new URL(value) } catch { throw new Error('Indique des origines Supabase et SneakLab valides.') }
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopback(url)))
    || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Une origine HTTPS sans chemin est requise hors boucle locale.')
  }
  return url.origin
}

main().catch(error => {
  if (error instanceof Error && !(error instanceof TypeError)) console.error(error.message)
  else console.error('Opération interrompue. Vérifie le projet et l’état avec --dry-run.')
  process.exitCode = 1
})
