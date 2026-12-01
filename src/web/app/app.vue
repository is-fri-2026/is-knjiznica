<script setup lang="ts">
import { sl } from '@nuxt/ui/locale'

useHead({
  htmlAttrs: { lang: 'sl' },
  link: ['cinzel-latin', 'cinzel-latin-ext'].map(f => ({ rel: 'preload', as: 'font', type: 'font/woff2', href: `/fonts/${f}.woff2`, crossorigin: '' })),
})
</script>

<template>
  <UApp
    :locale="sl"
    :toaster="{ position: 'bottom-right' }"
  >
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator
      color="#d9a845"
      :height="3"
    />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
