<script setup lang="ts">
defineProps<{ title: string, lead: string, steps: string[], story: string }>()
</script>

<template>
  <div class="page narrow">
    <PageHead
      :eyebrow="story"
      :title="title"
      :lead="lead"
    />

    <slot />

    <ol class="mt-10 space-y-4">
      <li
        v-for="(s, i) in steps"
        :key="i"
        class="flex gap-4"
      >
        <span
          class="tabular grid size-7 shrink-0 place-items-center rounded-full border border-ink-700 font-mono text-xs text-ink-200"
        >{{ i + 1 }}</span>
        <span class="pt-0.5 text-ink-100">{{ s }}</span>
      </li>
    </ol>
    <p class="mt-10 text-sm text-ink-300">
      Pride v končni različici. Do takrat uporabi iskanje v katalogu.
    </p>
    <UButton
      to="/"
      class="mt-4"
      icon="i-lucide-search"
    >
      V katalog
    </UButton>
  </div>
</template>
