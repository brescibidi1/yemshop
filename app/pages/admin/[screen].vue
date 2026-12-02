<script setup lang="ts">
import type { gsap } from 'gsap'
import { ADMIN_PASSWORD_MIN, validAdminEmail } from '~~/shared/admin-validation'

definePageMeta({
  layout:'admin-access',
  path:'/admin/:screen(connexion|inscription|mot-de-passe-oublie|nouveau-mot-de-passe|verification)',
  key: route => route.path,
  validate: route => ['connexion','inscription','mot-de-passe-oublie','nouveau-mot-de-passe','verification'].includes(String(route.params.screen)),
})
const route = useRoute()
const { t, te } = useI18n()
const { $gsap } = useNuxtApp()
const screen = String(route.params.screen)
const mode = screen === 'connexion' ? 'login' : screen === 'inscription' ? 'activate'
  : screen === 'mot-de-passe-oublie' ? 'forgot' : screen === 'nouveau-mot-de-passe' ? 'reset' : 'verify'
const getSession = useAdminSession()
const guest = {authorized:false,flow:null,email:null,pending:null} as const
const { data: session, error: sessionError, refresh: refreshSession, status: sessionStatus } = await useAsyncData('admin-access-' + mode, async () => {
  if (mode === 'forgot') return guest
  return getSession()
}, { default:()=>guest })
if (mode === 'login' && session.value?.authorized && !session.value.pending) await navigateTo('/admin',{replace:true})
const validFlow = computed(() => mode === 'activate' ? session.value?.flow === 'invite'
  : mode === 'reset' ? session.value?.flow === 'recovery' : true)
const details = reactive({email: session.value?.email ?? '', name:'', password:'', confirmation:''})
watch(() => session.value?.email, email => {
  if (mode === 'activate') details.email = email ?? ''
})
const pending = ref(false)
const submitted = ref(false)
const done = ref(false)
const error = ref('')
const cooldown = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
const root = useTemplateRef<HTMLElement>('root')
const form = useTemplateRef<HTMLFormElement>('form')
const heading = useTemplateRef<HTMLElement>('heading')
let motion: gsap.Context | undefined
const createsPassword = mode === 'activate' || mode === 'reset'
const passwordHint = computed(() => Math.min(4,Math.floor(details.password.length / 4)))
const fields = computed(() => ({
  name: mode === 'activate' && !details.name.trim() ? t('admin.errors.invalid_name') : '',
  email: (mode === 'login' || mode === 'forgot') && !validAdminEmail(details.email.trim()) ? t('admin.errors.invalid_email') : '',
  password: (mode === 'login' && !details.password) || (createsPassword && (details.password.length < ADMIN_PASSWORD_MIN || details.password.length > 128))
    ? t(mode === 'login' ? 'admin.requiredPassword' : 'admin.errors.weak_password') : '',
  confirmation: createsPassword && (!details.confirmation || details.password !== details.confirmation) ? t('admin.errors.password_mismatch') : '',
}))
const state = computed(() => {
  if (sessionError.value && ['verify','activate','reset'].includes(mode)) return 'sessionUnavailable'
  if (!validFlow.value) return mode === 'activate' ? (route.query.lien === 'invalide' ? 'invalidInvite' : 'noInvite') : 'noReset'
  if (done.value) return mode === 'forgot' ? 'sent' : 'updated'
  if (mode === 'verify' && !session.value?.pending) return 'invalidInvite'
  return mode
})

const title = computed(() => t('admin.states.' + state.value + '.title'))
const emphasis = computed(() => ['login','activate','forgot','reset'].includes(state.value) ? title.value.lastIndexOf(' ') : -1)
const statusIcon = computed(() => {
  if (state.value === 'sent') return 'ph:envelope-simple'
  if (state.value === 'updated') return 'ph:check-circle'
  if (state.value === 'invalidInvite' || state.value === 'noReset') return 'ph:link-break'
  if (mode === 'forgot') return 'ph:envelope-simple'
  return 'ph:shield-check'
})

useSeoMeta({title:()=>t('admin.states.' + state.value + '.title'),robots:'noindex, nofollow'})

function startCooldown() {
  cooldown.value = 60
  clearInterval(timer)
  timer = setInterval(() => {
    if (--cooldown.value <= 0) clearInterval(timer)
  },1000)
}

async function send() {
  if (pending.value || (mode === 'forgot' && cooldown.value > 0)) return
  error.value = ''
  submitted.value = true
  const invalid = Object.entries(fields.value).find(([,message])=>message)
  if (invalid) {
    await nextTick()
    form.value?.querySelector<HTMLElement>('[name=' + invalid[0] + ']')?.focus()
    return
  }
  pending.value = true
  try {
    const response = await $fetch<{ok:boolean;flow?:'invite'|'recovery'}>('/api/admin/auth/' + mode,{
      method:'POST', body:mode === 'verify' ? {} : details,
    })
    if (mode === 'login' || mode === 'activate') await navigateTo('/admin',{replace:true})
    else if (mode === 'verify') {
      if (response.flow === 'invite' || response.flow === 'recovery') {
        clearNuxtData('admin-access-' + (response.flow === 'invite' ? 'activate' : 'reset'))
        await navigateTo(response.flow === 'invite' ? '/admin/inscription' : '/admin/nouveau-mot-de-passe',{replace:true})
      } else {
        error.value = t('admin.errors.auth_unavailable')
      }
    }
    else {
      done.value = true
      if (mode === 'forgot') startCooldown()
    }
  } catch (failure) {
    const response = failure as {data?:{statusMessage?:string};statusMessage?:string}
    const code = response.data?.statusMessage ?? response.statusMessage ?? ''
    if (mode === 'verify' && code === 'invalid_link') {
      await navigateTo(session.value?.pending === 'recovery' ? '/admin/nouveau-mot-de-passe' : '/admin/inscription?lien=invalide',{replace:true})
    } else if ((mode === 'activate' || mode === 'reset') && code === 'invalid_link') {
      session.value = guest
    } else {
      error.value = te('admin.errors.' + code) ? t('admin.errors.' + code) : t('admin.errors.auth_unavailable')
    }
  } finally { pending.value = false }
}

function reveal() {
  if (!motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motion.add(() => {
    const animation = $gsap.timeline({defaults:{ease:'power2.out',overwrite:true,clearProps:'transform,opacity'}})
    animation.from('.access-content h1', { y:7, opacity:.7, duration:.24 })
      .from('.access-accent', { scaleX:.5, opacity:.65, duration:.2 }, .04)
      .from('.access-intro, .access-form, .access-recovery', { y:5, opacity:.8, duration:.22 }, .07)
  })
}
onMounted(() => {
  if (root.value && $gsap) {
    motion = $gsap.context(() => {},root.value)
    reveal()
  }
})
watch(state, () => { reveal(); heading.value?.focus({preventScroll:true}) }, {flush:'post'})
onUnmounted(() => { motion?.revert(); clearInterval(timer) })
</script>

<template>
  <section ref="root" class="access-screen">
    <div class="access-content">
      <h1 ref="heading" tabindex="-1"><template v-if="emphasis >= 0">{{ title.slice(0, emphasis + 1) }}<span>{{ title.slice(emphasis + 1) }}</span></template><template v-else>{{ title }}</template></h1>
      <span class="access-accent" aria-hidden="true"></span>
      <p class="access-intro">{{ t('admin.states.' + state + '.copy') }}</p>
      <form v-if="['login','activate','forgot','reset','verify'].includes(state)" ref="form" novalidate class="access-form" :aria-busy="pending" @submit.prevent="send">
        <AdminAccessField v-if="mode === 'activate'" v-model="details.name" name="name" :label="t('admin.name')" autocomplete="name" icon="ph:user" :error="submitted ? fields.name : ''" />
        <AdminAccessField v-if="['login','activate','forgot'].includes(mode)" v-model="details.email" name="email" type="email" :label="t('admin.email')" autocomplete="email" icon="ph:envelope-simple" :readonly="mode === 'activate'" :error="submitted ? fields.email : ''" />
        <AdminAccessField v-if="mode === 'login' || createsPassword" v-model="details.password" name="password" type="password" :label="t(mode === 'reset' ? 'admin.newPassword' : 'admin.password')" :autocomplete="createsPassword ? 'new-password' : 'current-password'" icon="ph:lock-key" :error="submitted ? fields.password : ''" />
        <div v-if="createsPassword" class="access-password-hint">
          <div class="access-strength" aria-hidden="true"><span v-for="index in 4" :key="index" :data-filled="passwordHint >= index || undefined" /></div>
          <p>{{ t('admin.passwordHint', {min:ADMIN_PASSWORD_MIN}) }}</p>
        </div>
        <AdminAccessField v-if="createsPassword" v-model="details.confirmation" name="confirmation" type="password" :label="t('admin.confirmPassword')" autocomplete="new-password" icon="ph:lock-key" :error="submitted ? fields.confirmation : ''" />
        <NuxtLink v-if="mode === 'login'" class="access-forgot" to="/admin/mot-de-passe-oublie">{{ t('admin.forgotLink') }}</NuxtLink>
        <p v-if="error" class="access-error" role="alert">{{ error }}</p>
        <AdminAccessAction submit :pending="pending">{{ t('admin.actions.' + mode + (pending ? 'Pending' : '')) }}</AdminAccessAction>
      </form>
      <div v-else class="access-recovery">
        <p v-if="error" class="access-error" role="alert">{{ error }}</p>
        <AdminAccessAction v-if="state === 'sessionUnavailable'" :pending="sessionStatus === 'pending'" @click="refreshSession()">{{ t('admin.retry') }}</AdminAccessAction>
        <AdminAccessAction v-else :to="state === 'noReset' ? '/admin/mot-de-passe-oublie' : '/admin/connexion'">{{ t(state === 'noReset' ? 'admin.newLink' : 'admin.back') }}</AdminAccessAction>
        <button v-if="state === 'sent'" type="button" class="access-link" :disabled="cooldown > 0 || pending" @click="send">{{ cooldown > 0 ? t('admin.resendWait',{seconds:cooldown}) : t('admin.resend') }}</button>
      </div>
      <p v-if="mode === 'login'" class="access-secondary">{{ t('admin.firstTime') }} <NuxtLink to="/admin/inscription">{{ t('admin.activateLink') }}</NuxtLink></p>
      <NuxtLink v-else-if="['activate','forgot','reset','verify'].includes(state)" class="access-secondary" to="/admin/connexion"><Icon name="ph:arrow-left" aria-hidden="true" /> {{ t('admin.back') }}</NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.access-content h1 { max-width:18ch; margin:0; white-space:pre-line; text-wrap:balance; font:600 clamp(1.9rem,3.27vw,3rem)/1.02 var(--street-font-display); }
.access-content h1:focus { outline:none; }
.access-content h1 span { color:var(--street-accent-ink); }
.access-accent { display:block; width:3.6rem; height:.46rem; margin-top:.45rem; border-top:3px solid var(--street-accent); border-radius:60% 90% 0 0; transform:rotate(-5deg); transform-origin:left center; }
.access-intro { margin-block:.48rem 1rem; font-size:.875rem; color:var(--street-text-muted); line-height:1.6; }
.access-form,.access-recovery { display:grid; gap:.82rem; }
.access-secondary,.access-forgot,.access-link { color:var(--street-text-muted); font-size:.8rem; font-weight:650; }
.access-secondary { display:block; margin-top:.8rem; }
.access-secondary a,.access-forgot,.access-link { color:var(--street-accent-ink); }
.access-forgot { justify-self:start; text-decoration:underline; text-underline-offset:2px; }
.access-link { min-height:44px; }
.access-link:disabled { color:var(--street-text-muted); }
.access-secondary a:hover,.access-secondary:is(a):hover,.access-forgot:hover,.access-link:enabled:hover { text-decoration:underline; text-underline-offset:3px; }
.access-error { padding:.55rem .72rem; background:var(--street-error-surface); color:var(--street-error); border-radius:.45rem; font-size:.78rem; }
.access-password-hint { display:grid; gap:.3rem; }
.access-password-hint p { font-size:.73rem; color:var(--street-text-muted); }
.access-strength { display:flex; gap:.22rem; }
.access-strength span { height:4px; width:2.05rem; background:var(--street-border); border-radius:3px; transition:background .18s ease; }
.access-strength span[data-filled] { background:var(--street-accent); }
.access-status-icon { width:2.3rem; height:2.3rem; display:grid; place-items:center; border-radius:.65rem; font-size:1.12rem; background:var(--street-accent-soft); color:var(--street-accent-ink); margin-bottom:.48rem; }
@media (min-width:801px) and (max-height:720px) {
  .access-content h1 { font-size:clamp(2rem,3.3vw,2.65rem); }
  .access-form,.access-recovery { gap:.6rem; }
  .access-intro { margin-bottom:.78rem; }
  .access-secondary { margin-top:.62rem; }
}
@media(prefers-reduced-motion:reduce) { .access-strength span { transition:none; } }
</style>
