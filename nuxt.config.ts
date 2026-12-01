import { icons as brandIcons } from '@iconify-json/fa6-brands'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: [
    '@nuxtjs/i18n',
    '@nuxt/icon',
    '@nuxt/fonts',
    function (_options, nuxt) {
      if (!nuxt.options.dev) return
      nuxt.hook('pages:extend', pages => {
        pages.push({
          name: 'street-objects-showcase',
          path: '/__street-objects',
          file: fileURLToPath(new URL('./app/showcase/StreetObjects.vue', import.meta.url)),
        }, {
          name: 'sculptural-hero-showcase',
          path: '/__street-objects/hero',
          file: fileURLToPath(new URL('./app/showcase/SculpturalHero.vue', import.meta.url)),
        })
      })
    },
  ],
  vite: { plugins: [tailwindcss()] },
  css: ['~/assets/css/main.css', '~/assets/css/street-objects.css', '~/assets/css/storefront.css'],
  runtimeConfig: {
    supabaseUrl: '',
    supabaseSecretKey: '',
    public: { whatsappNumber: '', instagramUsername: '', snapchatUsername: '' },
  },
  i18n: {
    defaultLocale: 'fr',
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
    locales: [{ code: 'fr', language: 'fr-BJ', file: 'fr.json' }],
  },
  icon: {
    serverBundle: { collections: ['ph'] },
    clientBundle: { scan: true, icons: ['shop-brand:whatsapp', 'shop-brand:instagram', 'shop-brand:snapchat'] },
    customCollections: [{
      prefix: 'shop-brand',
      width: brandIcons.width,
      height: brandIcons.height,
      icons: {
        whatsapp: brandIcons.icons.whatsapp!,
        instagram: brandIcons.icons.instagram!,
        snapchat: brandIcons.icons.snapchat!,
      },
    }],
  },
  fonts: {
    providers: { google: false, googleicons: false, fontshare: false, bunny: false, fontsource: false },
    families: [
      { name: 'Bricolage Grotesque', src: '/fonts/bricolage-grotesque-latin-wght-normal.woff2', weight: '200 800', style: 'normal', global: true },
      { name: 'Onest', src: '/fonts/onest-latin-wght-normal.woff2', weight: '100 900', style: 'normal', global: true },
      { name: 'Syne', src: '/fonts/syne-latin-800-normal.woff2', weight: 800, style: 'normal' },
      { name: 'Archivo Black', src: '/fonts/archivo-black-latin-400-normal.woff2', weight: 400, style: 'normal' },
      { name: 'Space Mono', src: '/fonts/space-mono-latin-400-normal.woff2', weight: 400, style: 'normal' },
    ],
  },
})
