<script setup lang="ts">
/** A final-milestone feature that is designed but not built yet. */
defineProps<{ title: string, lead: string, steps: string[], story: string }>()
const { libraryId } = useLibrary()
</script>

<template>
  <div class="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <div class="relative overflow-hidden rounded-2xl border-2 border-ink-800">
      <div class="absolute inset-0">
        <LibraryScene />
        <div class="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/90 to-ink-950/30" />
      </div>
      <div class="relative max-w-2xl p-6 sm:p-10">
        <UBadge
          color="neutral"
          variant="outline"
          :label="story"
        />
        <h1 class="font-display mt-4 text-4xl leading-tight text-white sm:text-5xl">
          {{ title }}
        </h1>
        <p class="mt-4 text-lg text-ink-100">
          {{ lead }}
        </p>
        <ol class="mt-8 space-y-3">
          <li
            v-for="(s, i) in steps"
            :key="i"
            class="flex gap-4"
          >
            <span
              class="numeral-outline w-8 shrink-0 text-4xl text-sakura-400"
              aria-hidden="true"
            >{{ i + 1 }}</span>
            <span class="pt-1 text-ink-100">{{ s }}</span>
          </li>
        </ol>
        <p class="mt-8 text-sm text-ink-300">
          Pride v končni različici. Do takrat uporabi iskanje v katalogu.
        </p>
        <UButton
          :to="libraryPath(libraryId)"
          class="mt-4"
          icon="i-lucide-search"
        >
          V katalog
        </UButton>
      </div>
    </div>
  </div>
</template>
