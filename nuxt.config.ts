import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: ['@nuxtjs/i18n', '@nuxt/icon', '@nuxt/fonts'],
  vite: { plugins: [tailwindcss()] },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    supabaseUrl: '',
    supabaseSecretKey: '',
    public: { whatsappNumber: '' },
  },
  i18n: {
    defaultLocale: 'fr',
    strategy: 'no_prefix',
    detectBrowserLanguage: false,
    locales: [{ code: 'fr', language: 'fr-BJ', file: 'fr.json' }],
  },
  icon: {
    serverBundle: { collections: ['lucide'] },
    clientBundle: { scan: true },
  },
  fonts: {
    providers: { google: false, googleicons: false, fontshare: false, bunny: false, fontsource: false },
    families: [
      { name: 'Syne', src: '/fonts/syne-latin-800-normal.woff2', weight: 800, style: 'normal' },
      { name: 'Archivo Black', src: '/fonts/archivo-black-latin-400-normal.woff2', weight: 400, style: 'normal' },
      { name: 'Space Mono', src: '/fonts/space-mono-latin-400-normal.woff2', weight: 400, style: 'normal' },
    ],
  },
})
