<script setup lang="ts">
import { sl } from '@nuxt/ui/locale'

useHead({ htmlAttrs: { lang: 'sl' } })
</script>

<template>
  <UApp
    :locale="sl"
    :toaster="{ position: 'bottom-right' }"
  >
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator
      color="#ff4f8b"
      :height="3"
    />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
