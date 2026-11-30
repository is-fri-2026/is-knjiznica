<template>
  <div class="grid min-h-dvh bg-ink-950 lg:grid-cols-[minmax(0,1.35fr)_minmax(420px,1fr)]">
    <section class="relative h-[38dvh] min-h-64 overflow-hidden border-b-2 border-ink-800 lg:sticky lg:top-0 lg:h-dvh lg:border-r-2 lg:border-b-0">
      <LibraryScene class="lg:hidden" /><LibraryScene
        tall
        class="max-lg:hidden"
      />
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-ink-950/40" />
      <NuxtLink
        to="/"
        class="absolute top-5 left-5 flex items-center gap-3 rounded-lg focus-visible:outline-offset-4 lg:top-8 lg:left-8"
        aria-label="Shelfie, domov"
      >
        <ShelfieMark class="size-10" />
        <span class="font-display text-2xl text-white lg:text-3xl">Shelfie</span>
      </NuxtLink>
      <p class="absolute right-5 bottom-5 left-5 max-w-md rounded-xl bg-ink-950/80 px-4 py-3 text-sm text-ink-100 backdrop-blur-sm lg:right-auto lg:bottom-8 lg:left-8 lg:text-base">
        Knjižnica v skupnem prostoru ni več zvezek na polici: vsak izvod ima rok, vsaka čakalna vrsta svoj red.
      </p>
    </section>
    <main class="flex items-center justify-center px-5 py-10 sm:px-10">
      <div class="w-full max-w-sm">
        <slot />
      </div>
    </main>
  </div>
</template>
