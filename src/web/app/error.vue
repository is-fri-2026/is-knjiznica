<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const notFound = computed(() => props.error.statusCode === 404)
useHead({ title: () => (notFound.value ? 'Te strani ni · Shelfie' : 'Napaka · Shelfie') })
</script>

<template>
  <UApp>
    <div class="relative grid min-h-dvh place-items-center overflow-hidden bg-ink-950 px-5">
      <LibraryScene class="absolute inset-0 opacity-40" />
      <div class="absolute inset-0 bg-ink-950/60" />
      <div class="relative max-w-lg text-center">
        <p class="numeral-outline text-[9rem] text-sakura-400">
          {{ error.statusCode }}
        </p>
        <h1 class="font-display mt-4 text-4xl text-white">
          {{ notFound ? 'Te knjige ni na polici.' : 'Nekaj se je zataknilo.' }}
        </h1>
        <p class="mt-3 text-ink-200">
          {{ notFound ? 'Stran, ki jo iščeš, ne obstaja ali pa je bila premaknjena.' : 'Poskusi znova čez trenutek. Če se ponovi, obvesti skrbnika.' }}
        </p>
        <UButton
          class="mt-8"
          size="xl"
          @click="clearError({ redirect: '/libraries' })"
        >
          Nazaj v knjižnico
        </UButton>
      </div>
    </div>
  </UApp>
</template>
