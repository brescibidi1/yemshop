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
const accountNotice = useState<'passwordChanged' | 'passwordChangedPartial' | undefined>('admin-account-notice')
const loginNotice = mode === 'login' ? accountNotice.value : undefined
accountNotice.value = undefined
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
const rejectedFlow = ref(false)
const resetWarning = ref(false)
const error = ref('')
const cooldown = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
const root = useTemplateRef<HTMLElement>('root')
const form = useTemplateRef<HTMLFormElement>('form')
const heading = useTemplateRef<HTMLElement>('heading')
const feedback = useTemplateRef<HTMLElement>('feedback')
let motion: gsap.Context | undefined
const createsPassword = mode === 'activate' || mode === 'reset'
const passwordHintId = useId()
const passwordLengthValid = computed(() => details.password.length >= ADMIN_PASSWORD_MIN && details.password.length <= 128)
const fields = computed(() => ({
  name: mode === 'activate' && (!details.name.trim() || details.name.trim().length > 100) ? t('admin.errors.invalid_name') : '',
  email: (mode === 'login' || mode === 'forgot') && !validAdminEmail(details.email.trim()) ? t('admin.errors.invalid_email') : '',
  password: (mode === 'login' && !details.password) || (createsPassword && !passwordLengthValid.value)
    ? t(mode === 'login' ? 'admin.requiredPassword' : 'admin.errors.weak_password') : '',
  confirmation: createsPassword && (!details.confirmation || details.password !== details.confirmation) ? t('admin.errors.password_mismatch') : '',
}))
const state = computed(() => {
  if (resetWarning.value) return 'resetWarning'
  if (done.value) return mode === 'activate' ? 'activated' : mode === 'forgot' ? 'sent' : 'updated'
  if (sessionError.value && ['verify','activate','reset'].includes(mode)) return 'sessionUnavailable'
  if (!validFlow.value) return mode === 'activate' ? (rejectedFlow.value || route.query.lien === 'invalide' ? 'invalidInvite' : 'noInvite') : 'noReset'
  if (mode === 'verify' && !session.value?.pending) return 'noVerification'
  return mode
})

const title = computed(() => t('admin.states.' + state.value + '.title'))
const isForm = computed(() => ['login','activate','forgot','reset','verify'].includes(state.value))
const contextLabel = computed(() => {
  if (state.value === 'activate') return t('admin.navigation.invitationVerified')
  if (state.value === 'reset') return t('admin.navigation.recoveryVerified')
  if (state.value === 'verify') return t('admin.navigation.' + (session.value?.pending === 'invite' ? 'activation' : 'recovery'))
  return ''
})
const verified = computed(() => state.value === 'activate' || state.value === 'reset')
const confirmed = computed(() => verified.value || state.value === 'activated' || state.value === 'updated')
const tone = computed(() => confirmed.value ? 'positive'
  : ['sessionUnavailable','resetWarning'].includes(state.value) ? 'warning'
  : ['invalidInvite','noReset','noVerification'].includes(state.value) ? 'attention' : 'neutral')
const contextIcon = computed(() => {
  if (confirmed.value) return 'solar:check-circle-bold-duotone'
  if (tone.value === 'warning') return 'solar:danger-triangle-bold-duotone'
  if (tone.value === 'attention') return 'solar:danger-circle-bold-duotone'
  if (state.value === 'verify') return 'solar:shield-check-linear'
  if (state.value === 'sent') return 'solar:letter-bold-duotone'
  return null
})
const recoveryAction = computed(() => {
  if (state.value === 'activated') return { to:'/admin', label:t('admin.openWorkspace') }
  if (state.value === 'noReset') return { to:'/admin/mot-de-passe-oublie', label:t('admin.newLink') }
  return { to:'/admin/connexion', label:t('admin.back') }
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
    if (response.ok !== true) {
      error.value = t('admin.errors.auth_unavailable')
      return
    }
    if (mode === 'login' || mode === 'activate') {
      if (mode === 'activate') done.value = true
      await navigateTo('/admin',{replace:true})
    }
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
      rejectedFlow.value = true
      session.value = guest
    } else if (mode === 'reset' && code === 'password_changed_revocation_failed') {
      resetWarning.value = true
    } else {
      error.value = te('admin.errors.' + code) ? t('admin.errors.' + code) : t('admin.errors.auth_unavailable')
    }
  } finally { pending.value = false }
}

function reveal() {
  if (!motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motion.add(() => {
    const animation = $gsap.timeline({defaults:{ease:'power2.out',overwrite:true,clearProps:'transform,opacity'}})
    animation.from('.access-heading', { y:6, opacity:.72, duration:.23 }, 0)
      .from('.access-journey', { y:5, opacity:.8, duration:.21 }, .08)
  })
}
onMounted(() => {
  if (root.value && $gsap) {
    motion = $gsap.context(() => {},root.value)
    reveal()
  }
})
watch(state, () => { reveal(); heading.value?.focus({preventScroll:true}) }, {flush:'post'})
watch(error, (message) => {
  const notice = feedback.value
  if (!message || !notice || !motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  motion.add(() => {
    $gsap.from(notice, { y:4, opacity:.6, duration:.17, ease:'power2.out', overwrite:true, clearProps:'transform,opacity' })
  })
}, {flush:'post'})
onUnmounted(() => { motion?.revert(); clearInterval(timer) })
</script>

<template>
  <section ref="root" class="access-screen">
    <div class="access-heading">
      <div v-if="contextIcon" class="access-context" :data-tone="tone">
        <Icon :name="contextIcon" mode="svg" aria-hidden="true" />
        <span v-if="contextLabel">{{ contextLabel }}</span>
      </div>
      <h1 ref="heading" tabindex="-1">{{ title }}</h1>
      <p>{{ t('admin.states.' + state + '.copy') }}</p>
    </div>
    <div class="access-journey">
      <p class="sr-only" role="status">
        {{ pending ? t('admin.actions.' + mode + 'Pending') : '' }}
      </p>
      <div v-if="loginNotice" class="access-context" :data-tone="loginNotice === 'passwordChanged' ? 'positive' : 'warning'" role="status">
        <Icon :name="loginNotice === 'passwordChanged' ? 'solar:check-circle-bold-duotone' : 'solar:danger-triangle-bold-duotone'" mode="svg" aria-hidden="true" />{{ t('adminAccount.' + loginNotice) }}
      </div>
      <form v-if="isForm" ref="form" novalidate class="access-form" :aria-busy="pending" @submit.prevent="send">
        <AdminAccessField v-if="mode === 'activate'" v-model="details.name" name="name" :label="t('admin.name')" autocomplete="name" icon="solar:user-linear" :error="submitted ? fields.name : ''" />
        <AdminAccessField v-if="['login','activate','forgot'].includes(mode)" v-model="details.email" name="email" type="email" :label="t('admin.email')" :autocomplete="mode === 'forgot' ? 'email' : 'username'" icon="solar:letter-linear" :readonly="mode === 'activate'" :error="submitted ? fields.email : ''" />
        <AdminAccessField v-if="mode === 'login' || createsPassword" v-model="details.password" name="password" type="password" :label="t(mode === 'reset' ? 'admin.newPassword' : 'admin.password')" :autocomplete="createsPassword ? 'new-password' : 'current-password'" icon="solar:lock-keyhole-linear" :error="submitted ? fields.password : ''" :hint-id="createsPassword ? passwordHintId : undefined">
          <template v-if="mode === 'login'" #label-action>
            <NuxtLink class="access-link" to="/admin/mot-de-passe-oublie">{{ t('admin.forgotLink') }}</NuxtLink>
          </template>
          <template v-if="createsPassword" #hint>
            <p :id="passwordHintId" class="access-password-hint" :data-met="passwordLengthValid || undefined">
              <Icon :name="passwordLengthValid ? 'solar:check-circle-bold-duotone' : 'solar:info-circle-linear'" mode="svg" aria-hidden="true" />
              {{ t('admin.passwordHint', {min:ADMIN_PASSWORD_MIN,max:128}) }}
            </p>
          </template>
        </AdminAccessField>
        <AdminAccessField v-if="createsPassword" v-model="details.confirmation" name="confirmation" type="password" :label="t('admin.confirmPassword')" autocomplete="new-password" icon="solar:lock-keyhole-linear" :error="submitted ? fields.confirmation : ''" />
        <p v-if="error" ref="feedback" class="access-error" role="alert">
          <Icon name="solar:danger-circle-bold-duotone" mode="svg" aria-hidden="true" />{{ error }}
        </p>
        <AdminAccessAction submit :pending="pending">{{ t('admin.actions.' + mode + (pending ? 'Pending' : '')) }}</AdminAccessAction>
      </form>
      <div v-else class="access-recovery">
        <p v-if="error" ref="feedback" class="access-error" role="alert"><Icon name="solar:danger-circle-bold-duotone" mode="svg" aria-hidden="true" />{{ error }}</p>
        <AdminAccessAction v-if="state === 'sessionUnavailable'" :pending="sessionStatus === 'pending'" @click="refreshSession()">{{ t(sessionStatus === 'pending' ? 'admin.actions.verifyPending' : 'admin.retry') }}</AdminAccessAction>
        <AdminAccessAction v-else :to="recoveryAction.to">{{ recoveryAction.label }}</AdminAccessAction>
        <AdminAccessAction v-if="state === 'sent'" variant="secondary" :disabled="cooldown > 0" :pending="pending" @click="send">
          {{ pending ? t('admin.actions.forgotPending') : cooldown > 0 ? t('admin.resendWait',{seconds:cooldown}) : t('admin.resend') }}
        </AdminAccessAction>
      </div>
      <div v-if="mode === 'login' || isForm || state === 'sessionUnavailable' || state === 'noReset'" class="access-secondary" :class="{'access-invitation':mode === 'login'}">
        <template v-if="mode === 'login'">
          <Icon class="access-auth-invitation-icon" name="solar:user-plus-linear" mode="svg" aria-hidden="true" />
          <span>{{ t('admin.firstTime') }}</span>
          <NuxtLink class="access-link" to="/admin/inscription">{{ t('admin.activateLink') }}</NuxtLink>
        </template>
        <NuxtLink v-else class="access-link" to="/admin/connexion">{{ t('admin.back') }}</NuxtLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.access-screen { width: min(100%, var(--access-screen-width, 408px)); min-width: 0; margin-inline: auto; }
.access-heading { margin-bottom: var(--access-space-large); }
.access-context { display: flex; align-items: center; gap: 7px; margin-bottom: 8px; color: var(--access-quiet); font-size: .8rem; font-weight: 640; }
.access-context[data-tone="positive"] { color: var(--access-good); }
.access-context[data-tone="warning"] { color: var(--access-warning); }
.access-context[data-tone="attention"] { color: var(--access-error); }
.access-context .iconify { flex: none; font-size: 20px; }
.access-heading h1 {
  color: var(--access-ink);
  font: var(--access-heading-weight, 800) var(--access-heading-size, clamp(1.57rem, 2.5vw, 2.15rem))/1.15 var(--access-type, var(--street-font-body));
  letter-spacing: -.033em;
  text-wrap: balance;
  scroll-margin-top: 75px;
}
.access-heading h1:focus { outline: none; }
.access-heading p { margin-top: 7px; max-width: 40ch; font-size: var(--access-text-body); line-height: 1.55; color: var(--access-quiet); }
.access-form, .access-recovery { display: grid; gap: var(--access-space-medium); }
.access-form > .access-action { margin-top: 3px; }
.access-secondary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0 var(--access-space-small);
  padding-top: 5px;
  margin-top: 14px;
  border-top: 1px solid var(--access-line);
  color: var(--access-quiet);
  font-size: .8rem;
}
.access-error, .access-password-hint { display: flex; align-items: flex-start; gap: 7px; font-size: .79rem; line-height: 1.45; }
.access-error { padding: 10px 11px; background: var(--access-error-well); color: var(--access-error); border-radius: 8px; }
.access-password-hint { color: var(--access-quiet); }
.access-password-hint[data-met] { color: var(--access-good); }
:is(.access-error, .access-password-hint) .iconify { flex: none; font-size: 16px; }
@media (min-width: 741px) and (max-height: 730px) {
  .access-heading { margin-bottom: 16px; }
  .access-form, .access-recovery { gap: 10px; }
  .access-secondary { margin-top: 10px; }
}
@media (max-width: 740px) {
  .access-heading h1 { font-size: var(--access-heading-size, clamp(1.55rem, 6.7vw, 1.9rem)); }
  .access-form, .access-recovery { gap: 15px; }
}
</style>
