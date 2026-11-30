<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Shelfie · knjižnica v skupnem prostoru' })

const { loggedIn } = useUserSession()
if (loggedIn.value) await navigateTo('/catalog', { replace: true })

const examples = [
  { book: { id: 11, title: 'Alamut', authors: 'Vladimir Bartol', genre: 'roman' }, status: { tone: 'held', headline: 'Čaka te', detail: 'prevzemi do petka' } },
  { book: { id: 12, title: 'Introduction to Algorithms', authors: 'Cormen, Leiserson, Rivest, Stein', genre: 'računalništvo' }, status: { tone: 'available', headline: 'Na voljo 2/3', detail: 'na polici zdaj' } },
  { book: { id: 13, title: 'Uvod v podatkovne baze', authors: 'Mahnič', genre: 'računalništvo' }, status: { tone: 'queued', headline: '2. v vrsti', detail: 'od 3 čakajočih' } },
  { book: { id: 14, title: 'My System', authors: 'Nimzowitsch', genre: 'šah' }, status: { tone: 'mine', headline: 'Pri tebi', detail: 'vrni do 14. 12.' } },
] as const
</script>

<template>
  <div class="min-h-dvh bg-ink-950">
    <section class="relative isolate min-h-[92dvh] overflow-hidden">
      <LibraryScene class="absolute inset-0 -z-10" />
      <div class="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950/95 via-ink-950/55 to-transparent" />
      <div class="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-ink-950 to-transparent" />

      <header class="flex items-center justify-between px-5 py-5 sm:px-10">
        <NuxtLink
          to="/"
          class="flex items-center gap-3"
        >
          <ShelfieMark class="size-10" />
          <span class="font-display text-2xl text-white">Shelfie</span>
        </NuxtLink>
        <nav class="flex items-center gap-2 rounded-xl bg-ink-950/75 p-1 backdrop-blur-sm">
          <UButton
            to="/login"
            color="neutral"
            variant="ghost"
            size="lg"
          >
            Prijava
          </UButton>
          <UButton
            to="/register"
            size="lg"
          >
            Nov račun
          </UButton>
        </nav>
      </header>

      <div class="px-5 pt-[8vh] pb-24 sm:px-10 lg:pt-[12vh]">
        <div class="max-w-3xl rounded-2xl bg-ink-950/70 p-5 backdrop-blur-[2px] sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <h1 class="font-display max-w-3xl text-5xl leading-[1.02] text-balance text-white sm:text-6xl lg:text-7xl">
            Kdo ima tisto knjigo? Shelfie ve.
          </h1>
          <p class="mt-6 max-w-xl text-lg text-ink-100">
            Izposoja, rezervacije in roki vračila za knjižnice študentskih domov, društev in klubov.
            Člani vidijo, kaj je na polici, se postavijo v vrsto in podaljšajo s telefonom. Skrbniku ni treba biti ves dan v sobi.
          </p>
          <div class="mt-9 flex flex-wrap gap-3">
            <UButton
              to="/register"
              size="xl"
              trailing-icon="i-lucide-arrow-right"
            >
              Ustvari račun
            </UButton>
            <UButton
              to="/login"
              size="xl"
              color="neutral"
              variant="soft"
            >
              Imam račun
            </UButton>
            <UButton
              to="/catalog"
              size="xl"
              color="neutral"
              variant="ghost"
              icon="i-lucide-library-big"
            >
              Prebrskaj katalog
            </UButton>
          </div>
        </div>
      </div>
    </section>

    <section class="relative px-5 pb-24 sm:px-10">
      <h2 class="font-display max-w-2xl text-3xl text-white sm:text-4xl">
        Vsaka knjiga nosi pas, ki pove, ali jo lahko odneseš domov.
      </h2>
      <p class="mt-4 max-w-2xl text-ink-300">
        Kot obi na japonskih knjigah: rumena pomeni, da izvod čaka tebe, zelena, da je na polici, modra, da si v vrsti. Brez zamudnin; kdor zamuja, si ne more izposoditi nič novega, dokler ne vrne.
      </p>
      <div class="mt-10 grid max-w-4xl grid-cols-2 gap-6 sm:grid-cols-4">
        <div
          v-for="ex in examples"
          :key="ex.book.id"
        >
          <BookCover :book="ex.book">
            <ObiBand :status="ex.status" />
          </BookCover>
        </div>
      </div>
      <p class="mt-3 text-xs text-ink-400">
        Primeri naslovnic; naslovnice Shelfie ustvari sam iz naslova in žanra.
      </p>
    </section>

    <footer class="flex flex-wrap items-center justify-between gap-4 border-t-2 border-ink-800 px-5 py-8 text-sm text-ink-400 sm:px-10">
      <p>Shelfie · projekt pri predmetu Informacijski sistemi</p>
      <NuxtLink
        to="/docs"
        class="underline hover:text-ink-200"
      >
        API dokumentacija
      </NuxtLink>
    </footer>
  </div>
</template>
