<script setup lang="ts">
/** App shell: left rail on desktop, top bar + slide-over rail on phones. */
const open = ref(false)
const { library } = useLibrary()
const route = useRoute()
watch(() => route.fullPath, () => (open.value = false))
</script>

<template>
  <div class="min-h-dvh bg-ink-950 lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
    <aside class="sticky top-0 hidden h-dvh border-r-2 border-ink-800 lg:block">
      <AppRail />
    </aside>

    <header class="sticky top-0 z-30 flex items-center gap-3 border-b-2 border-ink-800 bg-ink-950/90 px-4 py-3 backdrop-blur lg:hidden">
      <UButton
        icon="i-lucide-menu"
        color="neutral"
        variant="ghost"
        aria-label="Odpri meni"
        @click="open = true"
      />
      <NuxtLink
        to="/libraries"
        class="flex items-center gap-2"
        aria-label="Shelfie"
      >
        <ShelfieMark class="size-8" />
      </NuxtLink>
      <p class="min-w-0 flex-1 truncate font-bold text-white">
        {{ library?.name ?? 'Shelfie' }}
      </p>
    </header>

    <USlideover
      v-model:open="open"
      side="left"
      :ui="{ content: 'max-w-[300px] bg-ink-900' }"
      title="Meni"
      description="Navigacija po knjižnici"
    >
      <template #content>
        <AppRail @navigate="open = false" />
      </template>
    </USlideover>

    <main class="relative min-w-0">
      <slot />
    </main>
  </div>
</template>
