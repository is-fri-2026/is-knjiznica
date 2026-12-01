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
    viewTransition: true,
    head: {
      title: 'Shelfie',
      meta: [
        { name: 'description', content: 'Izposoja, rezervacije in roki vračila za knjižnice študentskih domov, društev in klubov.' },
        { name: 'theme-color', content: '#0e1226' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  css: ['~/assets/css/main.css'],

  colorMode: { preference: 'dark', fallback: 'dark' },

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
    errorHandler: '~~/server/error',
    // The API contract (docs/api/openapi.yaml) is bundled and served at /openapi.yaml.
    serverAssets: [{ baseName: 'openapi', dir: '../../../docs/api' }],
  },

  eslint: {
    config: { stylistic: true },
  },

  fonts: { providers: { google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false, adobe: false } },

  scalar: {
    url: '/openapi.yaml',
    metaData: { title: 'Shelfie API' },
  },
})
