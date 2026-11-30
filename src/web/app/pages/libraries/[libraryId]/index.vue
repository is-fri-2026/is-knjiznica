<script setup lang="ts">
import type { BookSummaryDto, LoanDto, ReservationDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const router = useRouter()
const { libraryId, library, isCurator, error: libraryError } = useLibrary()

useHead({ title: () => (library.value ? `${library.value.name} · Shelfie` : 'Katalog · Shelfie') })

// --- search state lives in the URL, so it survives reloads and the back button
const q = ref(typeof route.query.q === 'string' ? route.query.q : '')
const genre = ref(typeof route.query.genre === 'string' ? route.query.genre : '')
const onlyAvailable = ref(route.query.available === 'true')
const debouncedQ = refDebounced(q, 250)
const searching = computed(() => !!debouncedQ.value.trim() || !!genre.value || onlyAvailable.value)

watch([debouncedQ, genre, onlyAvailable], () => {
  router.replace({ query: { ...(debouncedQ.value.trim() ? { q: debouncedQ.value.trim() } : {}), ...(genre.value ? { genre: genre.value } : {}), ...(onlyAvailable.value ? { available: 'true' } : {}) } })
})

const base = computed(() => `/api/libraries/${libraryId.value}`)
const { data: all, status: allStatus } = useApi<Page<BookSummaryDto>>(() => `${base.value}/books`, { query: { pageSize: 100, sort: 'title' } })
const { data: results, status: resultStatus } = useApi<Page<BookSummaryDto>>(() => `${base.value}/books`, {
  query: computed(() => ({ pageSize: 100, q: debouncedQ.value.trim() || undefined, genre: genre.value || undefined, available: onlyAvailable.value ? 'true' : undefined })),
  immediate: searching.value,
  watch: [debouncedQ, genre, onlyAvailable],
})
const { data: genres } = useApi<{ genre: string, count: number }[]>(() => `${base.value}/genres`)
const { data: myLoans } = useApi<Page<LoanDto>>(() => `${base.value}/loans`, { query: { filter: 'active', pageSize: 50 } })
const { data: myReservations } = useApi<Page<ReservationDto>>(() => `${base.value}/reservations`, { query: { filter: 'open', pageSize: 50 } })

const books = computed(() => all.value?.items ?? [])
const byId = computed(() => new Map(books.value.map(b => [b.id, b])))

// --- rows of the wall
const loanRow = computed(() => (myLoans.value?.items ?? []).map(loan => ({ loan, book: byId.value.get(loan.book.id) })).filter(r => r.book))
const queueRow = computed(() => (myReservations.value?.items ?? []).map(r => ({ r, book: byId.value.get(r.book.id) })).filter(x => x.book))
const onShelf = computed(() => books.value.filter(b => b.availableCopies > 0))
const genreRows = computed(() => (genres.value ?? []).map(g => ({ ...g, books: books.value.filter(b => b.genre === g.genre) })).filter(g => g.books.length))
const recent = computed(() => [...books.value].sort((a, b) => b.id - a.id).slice(0, 12))

// --- spotlight: what matters to you most right now
const spotlight = computed(() => {
  const ready = myReservations.value?.items.find(r => r.status === 'ready')
  if (ready) {
    const book = byId.value.get(ready.book.id)
    if (book) return { book, title: `${book.title} te čaka na polici.`, line: `Izvod ${ready.copyLabel ?? ''} je pridržan zate do ${ready.readyUntil ? formatWeekday(ready.readyUntil) : 'roka'}. Daj ga skrbniku v izposojo.`, tone: 'held' as const }
  }
  const overdue = myLoans.value?.items.find(l => l.overdue)
  if (overdue) {
    const book = byId.value.get(overdue.book.id)
    if (book) return { book, title: `${book.title} je zamujena.`, line: `Rok je bil ${formatLong(overdue.dueAt)}. Dokler je ne vrneš, si ne moreš izposoditi nič novega.`, tone: 'overdue' as const }
  }
  const fresh = [...onShelf.value].sort((a, b) => b.id - a.id)[0] ?? books.value[0]
  if (fresh) return { book: fresh, title: fresh.title, line: fresh.availableCopies > 0 ? `Na polici zdaj: ${fresh.availableCopies} od ${fresh.totalCopies} ${plural(fresh.totalCopies, ['izvod', 'izvoda', 'izvodi', 'izvodov'])}. ${fresh.authors}.` : `${fresh.authors}. Vsi izvodi so izposojeni; rezerviraj in počakaj na vrsto.`, tone: 'feature' as const }
  return null
})

// --- signature move: the wall's light follows the focused cover
const focused = ref<string | null>(null)
const ambient = computed({
  get: () => focused.value ?? (spotlight.value ? coverStyle(spotlight.value.book).glow : '#8b7cff'),
  set: (v: string) => (focused.value = v),
})
const bookPath = (id: number) => libraryPath(libraryId.value, `/books/${id}`)
</script>

<template>
  <div
    class="wall relative min-h-dvh overflow-x-clip pb-16"
    :style="{ '--ambient': ambient }"
  >
    <!-- Ambient light, repainted by the focused cover -->
    <div
      class="ambient pointer-events-none absolute inset-x-0 top-0 h-[720px]"
      aria-hidden="true"
    />

    <div
      v-if="libraryError"
      class="p-10"
    >
      <UEmpty
        icon="i-lucide-library"
        title="Te knjižnice ni"
        description="Morda nisi njen član ali pa je bila izbrisana."
        :actions="[{ label: 'Moje knjižnice', to: '/libraries' }]"
      />
    </div>

    <template v-else>
      <!-- Search -->
      <div class="relative z-10 flex flex-col gap-4 px-5 pt-6 sm:px-8 lg:px-10 lg:pt-8">
        <div class="flex items-center gap-3">
          <UInput
            v-model="q"
            icon="i-lucide-search"
            size="xl"
            placeholder="Išči po naslovu, avtorju, ISBN ali žanru"
            class="min-w-0 flex-1"
            :ui="{ base: 'bg-ink-950/70 ring-2 ring-ink-700 focus-visible:ring-sakura-400 backdrop-blur-sm' }"
            aria-label="Iskanje po katalogu"
          >
            <template
              v-if="q"
              #trailing
            >
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="link"
                size="sm"
                aria-label="Počisti iskanje"
                @click="q = ''"
              />
            </template>
          </UInput>
          <UButton
            v-if="isCurator"
            :to="libraryPath(libraryId, '/books/new')"
            icon="i-lucide-plus"
            size="xl"
            class="max-sm:hidden"
          >
            Dodaj knjigo
          </UButton>
        </div>
        <div
          class="flex gap-2 overflow-x-auto pb-1"
          style="scrollbar-width: none"
        >
          <button
            type="button"
            class="chip"
            :class="{ on: onlyAvailable }"
            :aria-pressed="onlyAvailable"
            @click="onlyAvailable = !onlyAvailable"
          >
            <span class="size-2 rounded-full bg-mint" /> Na polici zdaj
          </button>
          <button
            type="button"
            class="chip"
            :class="{ on: !genre }"
            :aria-pressed="!genre"
            @click="genre = ''"
          >
            Vsi žanri
          </button>
          <button
            v-for="g in genres ?? []"
            :key="g.genre"
            type="button"
            class="chip capitalize"
            :class="{ on: genre === g.genre }"
            :aria-pressed="genre === g.genre"
            @click="genre = genre === g.genre ? '' : g.genre"
          >
            {{ g.genre }} <span class="tabular text-ink-400">{{ g.count }}</span>
          </button>
        </div>
      </div>

      <!-- Results -->
      <section
        v-if="searching"
        class="relative z-10 px-5 pt-8 sm:px-8 lg:px-10"
        aria-live="polite"
      >
        <h1 class="font-display text-3xl text-white">
          <template v-if="debouncedQ.trim()">
            Zadetki za »{{ debouncedQ.trim() }}«
          </template>
          <template v-else>
            Katalog
          </template>
          <span class="ml-2 align-middle font-sans text-base font-medium text-ink-400 tabular">{{ results?.total ?? '' }}</span>
        </h1>
        <div
          v-if="resultStatus === 'pending' && !results"
          class="mt-6 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-6"
        >
          <USkeleton
            v-for="i in 6"
            :key="i"
            class="aspect-[2/3] rounded-lg"
          />
        </div>
        <div
          v-else-if="results?.items.length"
          class="mt-6 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-6 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))]"
        >
          <NuxtLink
            v-for="book in results.items"
            :key="book.id"
            :to="bookPath(book.id)"
            class="group rounded-xl focus-visible:outline-offset-4"
          >
            <div class="transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:-translate-y-1">
              <BookCover :book="book">
                <ObiBand :status="obiStatus(book)" />
              </BookCover>
            </div>
            <p class="mt-3 line-clamp-2 font-bold leading-snug text-white group-hover:text-sakura-300">
              {{ book.title }}
            </p>
            <p class="mt-0.5 truncate text-sm text-ink-300">
              {{ book.authors }}
            </p>
          </NuxtLink>
        </div>
        <div
          v-else
          class="mt-10 max-w-xl rounded-2xl border-2 border-dashed border-ink-700 p-8"
        >
          <p class="font-display text-2xl text-white">
            Na polici ni nič takega.
          </p>
          <p class="mt-2 text-ink-300">
            Preveri črkovanje, poskusi samo priimek avtorja ali del naslova, ali pa odstrani filtre.
            Kmalu boš lahko opisal, kaj iščeš, s svojimi besedami (npr. »nekaj o grafih za začetnike«).
          </p>
          <div class="mt-5 flex flex-wrap gap-2">
            <UButton
              color="neutral"
              variant="soft"
              @click="q = ''; genre = ''; onlyAvailable = false"
            >
              Počisti iskanje
            </UButton>
            <UButton
              :to="libraryPath(libraryId, '/assistant')"
              color="neutral"
              variant="ghost"
              icon="i-lucide-sparkles"
            >
              Iskanje z opisom
            </UButton>
          </div>
        </div>
      </section>

      <!-- The wall -->
      <template v-else>
        <section
          v-if="spotlight"
          class="spotlight relative z-0 mx-5 mt-6 overflow-hidden rounded-2xl border-2 border-ink-800 sm:mx-8 lg:mx-10"
        >
          <div class="absolute inset-0">
            <LibraryScene :glow="ambient" />
            <div class="absolute inset-0 bg-gradient-to-r from-ink-950/95 via-ink-950/60 to-transparent" />
            <div class="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent" />
          </div>
          <div class="relative grid items-end gap-8 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_auto] md:p-12">
            <div class="max-w-2xl">
              <h1 class="font-display text-4xl leading-[1.05] text-balance text-white sm:text-5xl lg:text-6xl">
                {{ spotlight.title }}
              </h1>
              <p class="mt-4 max-w-xl text-base text-ink-100 sm:text-lg">
                {{ spotlight.line }}
              </p>
              <div class="mt-7 flex flex-wrap items-center gap-3">
                <UButton
                  :to="bookPath(spotlight.book.id)"
                  size="xl"
                  trailing-icon="i-lucide-arrow-right"
                >
                  Odpri knjigo
                </UButton>
                <UButton
                  :to="libraryPath(libraryId, '/loans')"
                  size="xl"
                  color="neutral"
                  variant="soft"
                >
                  Moje izposoje
                </UButton>
              </div>
            </div>
            <NuxtLink
              :to="bookPath(spotlight.book.id)"
              class="hero-cover order-first w-[9.5rem] rotate-[3deg] sm:w-40 md:order-none md:w-52 lg:w-60"
              :aria-label="spotlight.book.title"
            >
              <BookCover :book="spotlight.book">
                <ObiBand
                  :status="obiStatus(spotlight.book)"
                  size="lg"
                />
              </BookCover>
            </NuxtLink>
          </div>
        </section>

        <div class="relative z-10 mt-10 flex flex-col gap-10">
          <CoverRail
            v-if="loanRow.length"
            title="Bereš zdaj"
            :count="loanRow.length"
          >
            <template #actions>
              <UButton
                :to="libraryPath(libraryId, '/loans')"
                color="neutral"
                variant="link"
                size="sm"
                trailing-icon="i-lucide-arrow-right"
              >
                Vse izposoje
              </UButton>
            </template>
            <div
              v-for="{ loan, book } in loanRow"
              :key="loan.id"
              class="flex shrink-0 snap-start flex-col gap-3"
            >
              <CoverTile
                :book="book!"
                :to="bookPath(book!.id)"
                @focus-cover="ambient = $event"
              />
              <div class="w-[9.5rem] sm:w-[10.5rem]">
                <DueBar
                  :checked-out-at="loan.checkedOutAt"
                  :due-at="loan.dueAt"
                />
              </div>
            </div>
          </CoverRail>

          <CoverRail
            v-if="queueRow.length"
            title="Tvoje čakalne vrste"
            :count="queueRow.length"
          >
            <CoverTile
              v-for="{ r, book } in queueRow"
              :key="r.id"
              :book="book!"
              :to="bookPath(book!.id)"
              :numeral="r.status === 'waiting' ? r.position : null"
              @focus-cover="ambient = $event"
            />
          </CoverRail>

          <CoverRail
            v-if="onShelf.length"
            title="Na polici zdaj"
            :count="onShelf.length"
          >
            <CoverTile
              v-for="book in onShelf"
              :key="book.id"
              :book="book"
              :to="bookPath(book.id)"
              @focus-cover="ambient = $event"
            />
          </CoverRail>

          <CoverRail
            v-for="g in genreRows"
            :key="g.genre"
            :title="g.genre.charAt(0).toUpperCase() + g.genre.slice(1)"
            :count="g.books.length"
          >
            <CoverTile
              v-for="book in g.books"
              :key="book.id"
              :book="book"
              :to="bookPath(book.id)"
              @focus-cover="ambient = $event"
            />
          </CoverRail>

          <CoverRail
            v-if="recent.length > 3"
            title="Nedavno dodano"
          >
            <CoverTile
              v-for="book in recent"
              :key="book.id"
              :book="book"
              :to="bookPath(book.id)"
              @focus-cover="ambient = $event"
            />
          </CoverRail>

          <div
            v-if="allStatus === 'pending' && !all"
            class="flex gap-5 px-5 sm:px-8 lg:px-10"
          >
            <USkeleton
              v-for="i in 5"
              :key="i"
              class="aspect-[2/3] w-[10.5rem] shrink-0 rounded-lg"
            />
          </div>

          <div
            v-else-if="!books.length"
            class="mx-5 rounded-2xl border-2 border-dashed border-ink-700 p-8 sm:mx-8 lg:mx-10"
          >
            <p class="font-display text-2xl text-white">
              Polica je še prazna.
            </p>
            <p class="mt-2 max-w-xl text-ink-300">
              <template v-if="isCurator">
                Dodaj prvo knjigo z njenimi izvodi; vsak izvod dobi oznako z nalepke, npr. D-001.
              </template>
              <template v-else>
                Skrbnik knjižnice še ni vnesel knjig. Ko jih doda, se pojavijo tukaj.
              </template>
            </p>
            <UButton
              v-if="isCurator"
              :to="libraryPath(libraryId, '/books/new')"
              icon="i-lucide-plus"
              class="mt-5"
            >
              Dodaj prvo knjigo
            </UButton>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.ambient {
  background:
    radial-gradient(60% 55% at 70% 0%, color-mix(in oklab, var(--ambient) 34%, transparent), transparent 70%),
    radial-gradient(40% 40% at 10% 10%, color-mix(in oklab, var(--ambient) 14%, transparent), transparent 70%);
  transition: background 700ms var(--ease-out-expo);
}
@property --ambient { syntax: '<color>'; inherits: true; initial-value: #8b7cff; }
.wall { transition: --ambient 700ms var(--ease-out-expo); }
.spotlight { min-height: 22rem; }
.hero-cover { filter: drop-shadow(0 24px 30px rgb(0 0 0 / 0.55)); transition: rotate 400ms var(--ease-out-expo); }
.hero-cover:hover { rotate: 0deg; }
.chip {
  display: inline-flex; align-items: center; gap: 0.45rem; flex-shrink: 0;
  border: 2px solid var(--color-ink-700); border-radius: 999px; padding: 0.35rem 0.85rem;
  font-size: 0.875rem; font-weight: 700; color: var(--color-ink-100); background: color-mix(in oklab, var(--color-ink-950) 70%, transparent);
  transition: background-color 150ms, border-color 150ms, color 150ms;
}
.chip:hover { border-color: var(--color-ink-500); }
.chip.on { background: var(--color-ink-50); border-color: var(--color-ink-50); color: var(--color-ink-950); }
</style>
