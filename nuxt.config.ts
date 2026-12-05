import { icons as brandIcons } from '@iconify-json/fa6-brands'
import { icons as solarIcons } from '@iconify-json/solar'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { workspaceNavigationIcons } from './shared/workspace-navigation-icons'

// Solar by 480 Design, CC BY 4.0. Bundle only the administrative icons in use.
const accessIcons = [
  'letter-linear', 'lock-keyhole-linear', 'eye-linear', 'eye-closed-linear', 'danger-circle-bold-duotone', 'user-plus-linear',
  'user-linear', 'check-circle-bold-duotone', 'info-circle-linear', 'danger-triangle-bold-duotone', 'shield-check-linear', 'letter-bold-duotone',
]
const overviewIcons = [
  'document-add-bold-duotone', 'archive-bold-duotone', 'share-linear', 'delivery-linear', 'gallery-linear', 'pen-linear',
]
const categoryIcons = [
  'magnifier-linear', 'sort-vertical-linear', 'alt-arrow-up-linear', 'alt-arrow-down-linear', 'trash-bin-trash-linear', 'camera-linear',
]
const inventoryIcons = [
  'archive-linear', 'restart-linear', 'filter-linear', 'list-linear', 'widget-2-linear', 'check-square-linear',
  'alt-arrow-left-linear', 'tag-linear',
]
const studioIcons = [
  'add-square-linear', 'document-text-linear', 'document-text-bold-duotone', 'maximize-square-linear',
  'star-linear', 'star-bold-duotone', 'pen-bold-duotone', 'gallery-bold-duotone', 'widget-2-bold-duotone',
]
const productDetailIcons = ['upload-linear', 'layers-linear', 'calendar-linear', 'calculator-linear', 'tag-bold-duotone', 'menu-dots-bold-duotone']
const accountIcons = ['shield-keyhole-bold-duotone', 'user-id-bold-duotone', 'monitor-linear']
const adminIcons = [...accountIcons, ...accessIcons, ...workspaceNavigationIcons, ...overviewIcons, ...categoryIcons, ...inventoryIcons, ...studioIcons, ...productDetailIcons]

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  app: { head: {
    link: [
      { rel: 'icon', type: 'image/webp', href: '/images/sneaklab-logo.webp' },
      { rel: 'manifest', href: '/site.webmanifest' },
    ],
    meta: [{ property: 'og:site_name', content: 'SneakLab' }],
  } },
  // Pre-launch previews remain non-indexable until the verified catalogue is published.
  routeRules: {
    '/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/admin': { headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' } },
    '/admin/**': { headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' } },
    '/api/admin/**': { headers: { 'Cache-Control': 'private, no-store' } },
  },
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
    supabasePublishableKey: '',
    adminSiteUrl: '',
    public: { catalogPreview: false, lightLogoUrl: '' },
  },
  i18n: {
    defaultLocale: 'fr',
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
    locales: [{ code: 'fr', language: 'fr-BJ', file: 'fr.json' }],
  },
  icon: {
    serverBundle: { collections: ['ph'] },
    clientBundle: { scan: true, icons: ['shop-brand:whatsapp', 'shop-brand:instagram', 'shop-brand:snapchat', ...adminIcons.map(name => `solar:${name}`)] },
    customCollections: [{
      prefix: 'shop-brand',
      width: brandIcons.width,
      height: brandIcons.height,
      icons: {
        whatsapp: brandIcons.icons.whatsapp!,
        instagram: brandIcons.icons.instagram!,
        snapchat: brandIcons.icons.snapchat!,
      },
    }, {
      prefix: 'solar',
      width: solarIcons.width,
      height: solarIcons.height,
      icons: Object.fromEntries(adminIcons.map(name => [name, solarIcons.icons[name]!])),
    }],
  },
  fonts: {
    providers: { google: false, googleicons: false, fontshare: false, bunny: false, fontsource: false },
    families: [
      { name: 'Clash Display', src: '/fonts/clash-display-variable.woff2', weight: '200 700', style: 'normal', global: true },
      { name: 'Manrope', src: '/fonts/manrope-latin.woff2', weight: '200 800', style: 'normal', global: true },
      { name: 'Syne', src: '/fonts/syne-latin-800-normal.woff2', weight: 800, style: 'normal' },
      { name: 'Archivo Black', src: '/fonts/archivo-black-latin-400-normal.woff2', weight: 400, style: 'normal' },
      { name: 'Space Mono', src: '/fonts/space-mono-latin-400-normal.woff2', weight: 400, style: 'normal' },
    ],
  },
})
