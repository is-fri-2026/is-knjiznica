<script setup lang="ts">
/** A final-milestone feature that is designed but not built yet. */
defineProps<{ title: string, lead: string, steps: string[], story: string }>()
</script>

<template>
  <div class="max-w-3xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <UBadge
      color="neutral"
      variant="outline"
      :label="story"
    />
    <h1 class="font-display mt-4 text-4xl leading-tight text-balance text-white sm:text-5xl">
      {{ title }}
    </h1>
    <p class="mt-4 max-w-2xl text-lg text-ink-200">
      {{ lead }}
    </p>

    <slot />

    <ol class="mt-10 space-y-4">
      <li
        v-for="(s, i) in steps"
        :key="i"
        class="flex gap-4"
      >
        <span class="tabular grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink-700 font-mono text-xs text-ink-200">{{ i + 1 }}</span>
        <span class="pt-0.5 text-ink-100">{{ s }}</span>
      </li>
    </ol>
    <p class="mt-10 text-sm text-ink-300">
      Pride v končni različici. Do takrat uporabi iskanje v katalogu.
    </p>
    <UButton
      to="/catalog"
      class="mt-4"
      icon="i-lucide-search"
    >
      V katalog
    </UButton>
  </div>
</template>
