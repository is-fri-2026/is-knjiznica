// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    'nuxt-auth-utils',
    'nuxt-authorization',
    '@vueuse/nuxt/module',
    '@scalar/nuxt',
  ],

  devtools: { enabled: true },

  app: {
    head: {
      title: 'Shelfie',
      meta: [
        { name: 'description', content: 'Izposoja, rezervacije in roki vračila za knjižnice študentskih domov, društev in klubov.' },
        { name: 'theme-color', content: '#0f0c1d' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  css: ['~/assets/css/main.css'],

  // The night library has one light: always dark.
  colorMode: { preference: 'dark', fallback: 'dark' },

  // Override with env vars, e.g. NUXT_JWT_SECRET. The database uses DATABASE_URL (see server/utils/db.ts).
  runtimeConfig: {
    jwt: {
      secret: '',
      issuer: 'shelfie',
      audience: 'shelfie-api',
      expiresIn: '1h',
    },
  },

  // Scalar's bundle can't be server-rendered.
  routeRules: {
    '/docs/**': { ssr: false },
  },

  compatibilityDate: '2025-07-15',

  nitro: {
    // RFC 9457 Problem Details for /api; anything else falls through to Nuxt's error page.
    errorHandler: '~~/server/error',
    // The API contract (docs/api/openapi.yaml) is bundled and served at /openapi.yaml.
    serverAssets: [{ baseName: 'openapi', dir: '../../../docs/api' }],
  },

  eslint: {
    config: { stylistic: true },
  },

  fonts: {
    defaults: { subsets: ['latin', 'latin-ext'], weights: [400, 500, 700] },
    families: [
      { name: 'Dela Gothic One', provider: 'google', weights: [400] },
      { name: 'Zen Kaku Gothic New', provider: 'google', weights: [400, 500, 700] },
      { name: 'JetBrains Mono', provider: 'google', weights: [500] },
    ],
  },

  // API reference at /docs, rendered from the committed contract.
  scalar: {
    url: '/openapi.yaml',
    metaData: { title: 'Shelfie API' },
  },
})
