<script setup lang="ts">
import type { gsap } from 'gsap'
import { storefront } from '~/data/storefront'

const { t } = useI18n()
const { $gsap } = useNuxtApp()
const root = useTemplateRef<HTMLElement>('root')
const store = useStorefrontSettings()
const channels = useShopSocial()
const whatsapp = computed(() => channels.value.find(channel => channel.id === 'whatsapp')?.url)
const socials = computed(() => channels.value.filter(channel => channel.id !== 'whatsapp'))
const email = computed(() => {
  const address = store.value?.email
  return address ? 'mailto:' + encodeURIComponent(address).replace('%40', '@') : undefined
})
const hasContact = computed(() => channels.value.length > 0 || Boolean(email.value))
let motion: gsap.Context | undefined

useSeoMeta({
  title: () => t('assistance.contact.eyebrow'),
  description: () => t(hasContact.value ? 'assistance.contact.intro' : 'assistance.contact.unavailable'),
  robots: 'noindex,follow',
})

onMounted(() => {
  if (!$gsap || !root.value || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return
  motion = $gsap.context(() => {
    $gsap.from('[data-contact-enter]', {
      y: 12,
      opacity: .65,
      duration: .42,
      ease: 'power2.out',
      stagger: .065,
      clearProps: 'opacity,transform',
    })
    $gsap.from('[data-contact-image]', { scale: 1.045, duration: .8, ease: 'power2.out', clearProps: 'transform' })
  }, root.value)
})
onUnmounted(() => motion?.revert())
</script>

<template>
  <main ref="root" class="contact-page">
    <section class="contact-hero" data-retail-surface="dark" aria-labelledby="contact-title">
      <div class="contact-content">
        <p class="contact-kicker" data-contact-enter>{{ t('assistance.contact.eyebrow') }}</p>
        <h1 id="contact-title" data-contact-enter>{{ t('assistance.contact.titleStart') }} <span>{{ t('assistance.contact.titleEnd') }}</span></h1>
        <p class="contact-intro" data-contact-enter>{{ t(hasContact ? 'assistance.contact.intro' : 'assistance.contact.unavailable') }}</p>

        <div v-if="hasContact" class="contact-channels" data-contact-enter>
          <div v-if="whatsapp || email" class="contact-primary">
            <a v-if="whatsapp" :href="whatsapp" class="street-action" target="_blank" rel="noopener noreferrer">
              <WhatsAppLogo />{{ t('assistance.whatsapp') }}
            </a>
            <a v-if="email" :href="email" class="street-action" :data-variant="whatsapp ? 'outline' : undefined">
              <Icon name="ph:envelope-simple" aria-hidden="true" />{{ t('assistance.email') }}
            </a>
          </div>
          <ul v-if="socials.length" class="contact-social" :aria-label="t('modern.socialHeading')">
            <li v-for="channel in socials" :key="channel.id">
              <a :href="channel.url" target="_blank" rel="noopener noreferrer">
                <Icon :name="'shop-brand:' + channel.id" mode="svg" aria-hidden="true" />{{ channel.name }}
                <Icon name="ph:arrow-up-right" class="contact-arrow" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div class="contact-photo">
        <img src="/images/hero.webp" alt="" width="1536" height="1024" fetchpriority="high" decoding="async" data-contact-image>
      </div>
    </section>

    <nav class="street-container contact-assistance" aria-labelledby="contact-assistance-title">
      <h2 id="contact-assistance-title">{{ t('assistance.contact.shoppingTitle') }}</h2>
      <div class="contact-resources">
        <SizeGuideLink class="contact-resource">
          <Icon name="ph:ruler" aria-hidden="true" />
          <span>{{ t('footer.sizing') }}</span>
          <Icon name="ph:arrow-up-right" class="contact-arrow" aria-hidden="true" />
        </SizeGuideLink>
        <NuxtLink :to="storefront.shipping" class="contact-resource">
          <Icon name="ph:truck" aria-hidden="true" />
          <span>{{ t('footer.shipping') }}</span>
          <Icon name="ph:arrow-right" class="contact-arrow" aria-hidden="true" />
        </NuxtLink>
        <NuxtLink :to="storefront.collections" class="contact-resource">
          <Icon name="ph:handbag-simple" aria-hidden="true" />
          <span>{{ t('assistance.contact.catalog') }}</span>
          <Icon name="ph:arrow-right" class="contact-arrow" aria-hidden="true" />
        </NuxtLink>
      </div>
    </nav>
  </main>
</template>

<style scoped>
.contact-page { background:var(--street-page); }
.contact-hero {
  --contact-inset:max(var(--street-gutter),calc((100vw - var(--street-container)) / 2));
  display:grid;
  grid-template-columns:minmax(0,46fr) minmax(0,54fr);
  min-height:clamp(27rem,36vw,33rem);
  background:var(--street-black);
  color:var(--street-text);
}
.contact-content {
  display:flex;
  flex-direction:column;
  justify-content:center;
  min-width:0;
  padding:clamp(2rem,4.3vw,4rem) clamp(1.3rem,3.4vw,3.5rem) clamp(2rem,4.3vw,4rem) var(--contact-inset);
}
.contact-kicker {
  display:flex;
  align-items:center;
  gap:.62rem;
  margin-bottom:.95rem;
  color:var(--street-accent-ink);
  font-size:var(--street-type-caption);
  font-weight:750;
}
.contact-kicker::before { content:''; width:1.4rem; height:2px; background:var(--street-accent); }
.contact-content h1 { font:600 clamp(2.75rem,5.3vw,5.15rem)/.99 var(--street-font-display); }
.contact-content h1 span { display:block; color:var(--street-accent); }
.contact-intro { max-width:40ch; margin-top:1rem; font-size:var(--street-type-body); color:var(--street-text-muted); }
.contact-channels { margin-top:clamp(1.25rem,2.5vw,2rem); }
.contact-primary,.contact-social { display:flex; flex-wrap:wrap; gap:.55rem; }
.contact-primary .street-action { padding-inline:.82rem; }
.contact-primary .street-action:not([data-variant]):hover { background:var(--street-action-hover); }
.contact-primary .street-action[data-variant="outline"]:hover { background:var(--street-action-quiet-hover); }
.contact-social { column-gap:1.15rem; }
.contact-primary + .contact-social { margin-top:.75rem; border-top:1px solid var(--street-border); }
.contact-social a { display:flex; align-items:center; gap:.43rem; min-height:44px; font-size:var(--street-type-small); font-weight:650; }
.contact-social a:hover { color:var(--street-accent-ink); }
.contact-photo { position:relative; min-width:0; overflow:hidden; background:var(--street-black); }
.contact-photo img { position:absolute; width:100%; height:100%; object-fit:cover; object-position:65% 62%; }
.contact-assistance {
  display:grid;
  grid-template-columns:minmax(12rem,.37fr) minmax(0,1fr);
  gap:clamp(1rem,3.5vw,3.5rem);
  align-items:center;
  padding-block:clamp(1.35rem,3.5vw,3.1rem);
}
.contact-assistance h2 { font:600 var(--street-type-h3)/1.08 var(--street-font-display); }
.contact-resources { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); }
.contact-resource {
  display:grid;
  grid-template-columns:auto minmax(0,1fr) auto;
  gap:clamp(.38rem,1vw,.8rem);
  align-items:center;
  min-height:3.3rem;
  padding-inline:clamp(.6rem,1.7vw,1.4rem);
  border-inline-start:1px solid var(--street-border);
  font-size:var(--street-type-small);
  font-weight:700;
}
.contact-resource > :first-child { font-size:var(--street-icon); color:var(--street-accent-ink); }
.contact-arrow { font-size:var(--street-icon-sm); transition:transform .18s ease; }
.contact-resource:hover { color:var(--street-accent-ink); }
.contact-resource:hover .contact-arrow,.contact-social a:hover .contact-arrow { transform:translateX(3px); }

@media (max-width:59rem) {
  .contact-hero { grid-template-columns:minmax(0,1fr) minmax(0,1fr); }
  .contact-assistance { grid-template-columns:1fr; gap:.7rem; }
  .contact-resource:first-child { padding-inline-start:0; border-inline-start:0; }
}
@media (max-width:43.75rem) {
  .contact-hero { min-height:0; grid-template-columns:minmax(0,1fr); }
  .contact-content { padding:1.65rem var(--street-gutter) 1.2rem; }
  .contact-kicker { margin-bottom:.7rem; }
  .contact-content h1 { font-size:clamp(2.5rem,10.3vw,3.7rem); }
  .contact-intro { margin-top:.7rem; font-size:var(--street-type-small); }
  .contact-channels { margin-top:1.05rem; }
  .contact-primary .street-action { min-height:44px; font-size:var(--street-type-caption); }
  .contact-photo { height:clamp(11rem,45vw,15rem); }
  .contact-photo img { object-position:65% 71%; }
  .contact-assistance { padding-block:1.35rem 1.55rem; }
  .contact-resources { grid-template-columns:1fr; border-top:1px solid var(--street-border); }
  .contact-resource { min-height:47px; padding-inline:0; border-inline-start:0; border-bottom:1px solid var(--street-border); }
}
@media (max-width:22.5rem) {
  .contact-primary { display:grid; }
}
@media (prefers-reduced-motion:reduce) {
  .contact-arrow { transition:none; }
  .contact-resource:hover .contact-arrow,.contact-social a:hover .contact-arrow { transform:none; }
}
</style>
