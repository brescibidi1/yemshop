import assert from 'node:assert/strict'
import { createHmac, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'

const key = 'fake-server-key-for-local-test'
const id = randomUUID()
const active = randomUUID()
const recovery = randomUUID()
let access = 'active'
let logoutFails = false
let resets = 0
let revocations = 0
let recoveryRequests = 0
let recoveryBudget = true
let activationFails = false
let existingPassword = false
const user = {id,email:'admin@example.test',aud:'authenticated',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()}
const backend = createServer(async (req,res) => {
  res.setHeader('Content-Type','application/json')
  if (req.url === '/auth/v1/user') {
    if (req.method === 'PUT') {
      resets++
      if (existingPassword) {
        res.statusCode = 422
        return res.end('{"error_code":"same_password","message":"simulated"}')
      }
    }
    return res.end(JSON.stringify(user))
  }
  if (req.url === '/auth/v1/logout?scope=global') {
    res.statusCode = logoutFails ? 500 : 204
    return res.end(logoutFails ? '{"message":"simulated"}' : '')
  }
  if (req.url.startsWith('/auth/v1/recover')) {
    recoveryRequests++
    return res.end('{}')
  }
  if (req.url === '/auth/v1/.well-known/jwks.json') return res.end('{"keys":[]}')
  if (req.url === '/rest/v1/rpc/admin_access') return res.end(JSON.stringify(access))
  if (req.url === '/rest/v1/rpc/admin_session_active') {
    let body = ''
    for await (const chunk of req) body += chunk
    return res.end(JSON.stringify(access === 'active' && JSON.parse(body).auth_session_id === active))
  }
  if (req.url === '/rest/v1/rpc/invalidate_admin_sessions') {
    revocations++
    return res.end('null')
  }
  if (req.url === '/rest/v1/rpc/allow_admin_recovery') return res.end(JSON.stringify(recoveryBudget))
  if (req.url === '/rest/v1/rpc/admit_admin_session') {
    if (activationFails) {
      res.statusCode = 503
      return res.end('{"message":"simulated"}')
    }
    access = 'active'
    return res.end('true')
  }
  res.statusCode = 404
  res.end('{}')
})
backend.listen(0,'127.0.0.1')
await once(backend,'listening')
const listener = createServer()
listener.listen(0,'127.0.0.1')
await once(listener,'listening')
const {port} = listener.address()
await new Promise(resolve => listener.close(resolve))
const base = 'http://127.0.0.1:' + port
const child = spawn(process.execPath,['.output/server/index.mjs'],{
  env:{...process.env, NITRO_HOST:'127.0.0.1', NITRO_PORT:String(port),
    NUXT_SUPABASE_URL:'http://127.0.0.1:' + backend.address().port,
    NUXT_SUPABASE_SECRET_KEY:key, NUXT_SUPABASE_PUBLISHABLE_KEY:'fake-publishable-key',
    NUXT_ADMIN_SITE_URL:'https://sneaklab.example.test'},
  stdio:['ignore','pipe','inherit'],
})
const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url')
function cookie(sessionId) {
  const session = b64({access_token:b64({alg:'HS256',typ:'JWT'}) + '.' + b64({
    sub:id,session_id:sessionId,role:'authenticated',exp:Math.floor(Date.now()/1000)+600,
  }) + '.c2ln',refresh_token:'fake-refresh-token',expires_at:Math.floor(Date.now()/1000)+600,user})
  return 'yem-admin-session=base64-' + session
}
function marker(sessionId, expiration, type='recovery') {
  const body = b64({type,sessionId,exp:expiration})
  return '; yem-admin-flow=' + body + '.' + createHmac('sha256','yem-shop/auth/flow/' + key).update(body).digest('base64url')
}
try {
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(() => { throw new Error('Nitro exited') })])
  const getSession = async value => {
    const reply = await fetch(base + '/api/admin/auth/session',{headers:{cookie:value},signal:AbortSignal.timeout(10000)})
    assert.equal(reply.status,200)
    return await reply.json()
  }
  assert.equal((await getSession(cookie(active))).authorized,true)
  for (const state of ['pending','denied',null]) {
    access = state
    assert.equal((await getSession(cookie(active))).authorized,false)
  }
  access = 'active'
  for (const value of [cookie(recovery),cookie(recovery)+marker(recovery,Date.now()-6000),cookie(recovery)+marker(recovery,Date.now()+6000)]) {
    assert.equal((await getSession(value)).authorized,false)
    const guarded = await fetch(base + '/admin',{headers:{cookie:value},redirect:'manual',signal:AbortSignal.timeout(10000)})
    assert.equal(guarded.headers.get('location'),'/admin/connexion')
  }
  console.log('PASS Nitro avec Auth simulé : actif, pending, désactivé, non autorisé, récupération avec marqueur valide/absent/expiré et redirection SSR')
  const post = (action,body,value='') => fetch(base + '/api/admin/auth/' + action,{
    method:'POST',headers:{origin:'https://sneaklab.example.test','content-type':'application/json',cookie:value},
    body:JSON.stringify(body),signal:AbortSignal.timeout(10000),
  })
  const password = 'isolated-test-password'
  const details = {password,confirmation:password}
  assert.equal((await post('reset',details,cookie(recovery))).status,403)
  assert.equal(resets,0)
  const verified = cookie(recovery) + marker(recovery,Date.now()+600000)
  for (const fail of [false,true]) {
    logoutFails = fail
    const result = await post('reset',details,verified)
    assert.equal(result.status,fail ? 503 : 200)
    if (fail) assert.equal((await result.json()).statusMessage,'password_changed_revocation_failed')
    assert.ok(result.headers.getSetCookie().some(value => value.startsWith('yem-admin-session=;')))
  }
  assert.equal(resets,2)
  assert.equal(revocations,4)
  console.log('PASS changement du mot de passe, refus hors contexte, nettoyage des cookies et erreur de révocation')
  const address = { email:'admin@example.test' }
  assert.deepEqual(await (await post('forgot',address)).json(),{ok:true})
  recoveryBudget = false
  assert.deepEqual(await (await post('forgot',address)).json(),{ok:true})
  assert.equal(recoveryRequests,1)
  console.log('PASS demande de récupération et réponse neutre après limitation')
  access = 'pending'
  activationFails = true
  const activation = cookie(active) + marker(active,Date.now()+600000,'invite')
  const activationDetails = {...details,name:'Admin de test'}
  assert.equal((await post('activate',activationDetails,cookie(active))).status,403)
  assert.equal((await post('activate',activationDetails,activation)).status,503)
  assert.equal(resets,3)
  assert.equal((await getSession(activation)).authorized,false)
  activationFails = false
  existingPassword = true
  assert.equal((await post('activate',activationDetails,activation)).status,200)
  assert.equal((await getSession(cookie(active))).authorized,true)
  console.log('PASS panne après écriture Auth : accès refusé puis reprise avec invitation vérifiée')
} finally {
  child.kill()
  backend.close()
}
