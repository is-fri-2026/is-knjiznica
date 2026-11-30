<script setup lang="ts">
import type { BookSummaryDto, LoanDto, ReservationDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'

/**
 * Story 1 across libraries: one catalogue over every library the member belongs to,
 * narrowed to one library with a chip. What needs the member's attention (a copy
 * waiting for them, an overdue loan) comes first; then rows of covers.
 * A logged-out visitor browses every library's catalogue read-only; borrowing and
 * reserving ask them to log in.
 */
useHead({ title: 'Katalog · Shelfie' })

const route = useRoute()
const router = useRouter()
const { loggedIn } = useUserSession()
const { data: me, status: meStatus } = useMe()

// --- search state lives in the URL, so it survives reloads and the back button
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const q = ref(str(route.query.q))
const genre = ref(str(route.query.genre))
const library = ref(Number(route.query.library) || 0)
const onlyAvailable = ref(route.query.available === 'true')
const debouncedQ = refDebounced(q, 250)
const searching = computed(() => !!debouncedQ.value.trim() || !!genre.value || onlyAvailable.value)

watch([debouncedQ, genre, onlyAvailable, library], () => {
  router.replace({ query: {
    ...(debouncedQ.value.trim() ? { q: debouncedQ.value.trim() } : {}),
    ...(genre.value ? { genre: genre.value } : {}),
    ...(onlyAvailable.value ? { available: 'true' } : {}),
    ...(library.value ? { library: String(library.value) } : {}),
  } })
})
// A genre may not exist in the newly chosen library.
watch(library, () => (genre.value = ''))

const scope = computed(() => (library.value ? { library: library.value } : {}))
// A visitor's wall loads every library once and narrows on the client, so the library chips keep all libraries.
const { data: all, status: allStatus } = useApi<Page<BookSummaryDto>>('/api/books', { query: computed(() => ({ pageSize: 100, sort: 'title', ...(loggedIn.value ? scope.value : {}) })) })
const { data: results, status: resultStatus } = useApi<Page<BookSummaryDto>>('/api/books', {
  query: computed(() => ({ pageSize: 100, q: debouncedQ.value.trim() || undefined, genre: genre.value || undefined, available: onlyAvailable.value ? 'true' : undefined, ...scope.value })),
  immediate: searching.value,
  watch: [debouncedQ, genre, onlyAvailable, library],
})
const { data: genres } = useApi<{ genre: string, count: number }[]>('/api/genres', { query: scope })
// Only a logged-in member has loans and reservations; a visitor fetches neither.
const mine = { immediate: loggedIn.value, watch: loggedIn.value ? undefined : false as const }
const { data: myLoans } = useApi<Page<LoanDto>>('/api/me/loans', { query: computed(() => ({ filter: 'active', pageSize: 50, ...scope.value })), ...mine })
const { data: myReservations } = useApi<Page<ReservationDto>>('/api/me/reservations', { query: computed(() => ({ filter: 'open', pageSize: 50, ...scope.value })), ...mine })

/** My libraries, or for a visitor every library that has books. */
const libraries = computed(() => {
  if (loggedIn.value) return me.value?.libraries ?? []
  const seen = new Map<number, { id: number, name: string }>()
  for (const b of all.value?.items ?? []) seen.set(b.libraryId, { id: b.libraryId, name: b.libraryName })
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name, 'sl'))
})
const libraryName = (id: number) => libraries.value.find(l => l.id === id)?.name ?? ''

const books = computed(() => {
  const items = all.value?.items ?? []
  return !loggedIn.value && library.value ? items.filter(b => b.libraryId === library.value) : items
})
const byId = computed(() => new Map(books.value.map(b => [b.id, b])))
/** Library names on covers only when the wall mixes libraries. */
const showLibrary = computed(() => libraries.value.length > 1 && !library.value)
const tileLibrary = (b: BookSummaryDto) => (showLibrary.value ? libraryName(b.libraryId) : null)
const bookPath = (b: { id: number, libraryId: number }) => `/libraries/${b.libraryId}/books/${b.id}`

// --- needs attention: a copy held for you, an overdue loan
const attention = computed(() => [
  ...(myReservations.value?.items ?? []).filter(r => r.status === 'ready').map(r => ({
    key: `r${r.id}`,
    tone: 'held' as const,
    to: bookPath({ id: r.book.id, libraryId: r.libraryId }),
    book: r.book,
    title: `${r.book.title} te čaka`,
    line: `Izvod ${r.copyLabel ?? ''} je pridržan do ${r.readyUntil ? formatWeekday(r.readyUntil) : 'roka'}. Daj ga skrbniku v izposojo.`,
    library: libraryName(r.libraryId),
  })),
  ...(myLoans.value?.items ?? []).filter(l => l.overdue).map(l => ({
    key: `l${l.id}`,
    tone: 'overdue' as const,
    to: bookPath({ id: l.book.id, libraryId: l.libraryId }),
    book: l.book,
    title: `${l.book.title} je zamujena`,
    line: `Rok je bil ${formatLong(l.dueAt)}. Dokler je ne vrneš, si v tej knjižnici ne moreš izposoditi nič novega.`,
    library: libraryName(l.libraryId),
  })),
])

// --- rows of the wall
const loanRow = computed(() => (myLoans.value?.items ?? []).map(loan => ({ loan, book: byId.value.get(loan.book.id) })).filter(r => r.book))
const queueRow = computed(() => (myReservations.value?.items ?? []).filter(r => r.status === 'waiting').map(r => ({ r, book: byId.value.get(r.book.id) })).filter(x => x.book))
const onShelf = computed(() => books.value.filter(b => b.availableCopies > 0))
const genreRows = computed(() => (genres.value ?? []).map(g => ({ ...g, books: books.value.filter(b => b.genre === g.genre) })).filter(g => g.books.length))
const recent = computed(() => [...books.value].sort((a, b) => b.id - a.id).slice(0, 12))

function clearSearch() {
  q.value = ''
  genre.value = ''
  onlyAvailable.value = false
}
</script>

<template>
  <div class="pb-16">
    <!-- No library yet -->
    <div
      v-if="loggedIn && meStatus === 'success' && !libraries.length"
      class="max-w-2xl px-5 py-10 sm:px-8 lg:px-10"
    >
      <h1 class="font-display text-4xl text-white">
        Še nisi član nobene knjižnice.
      </h1>
      <p class="mt-3 text-ink-300">
        Skrbnika svoje knjižnice prosi, naj te doda z e-naslovom <strong class="font-mono text-ink-100">{{ me?.user.email }}</strong>, ali pa ustanovi svojo.
      </p>
      <UButton
        to="/libraries/new"
        icon="i-lucide-plus"
        class="mt-6"
      >
        Ustanovi knjižnico
      </UButton>
    </div>

    <template v-else>
      <!-- Search and filters -->
      <div class="flex flex-col gap-3 px-5 pt-6 sm:px-8 lg:px-10 lg:pt-8">
        <UInput
          v-model="q"
          icon="i-lucide-search"
          size="xl"
          placeholder="Išči po naslovu, avtorju, ISBN ali žanru"
          class="w-full"
          :ui="{ base: 'bg-ink-900 ring-2 ring-ink-800 focus-visible:ring-sakura-400' }"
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

        <div
          v-if="libraries.length > 1"
          class="chips"
          role="group"
          aria-label="Knjižnica"
        >
          <button
            type="button"
            class="chip"
            :class="{ on: !library }"
            :aria-pressed="!library"
            @click="library = 0"
          >
            Vse knjižnice
          </button>
          <button
            v-for="l in libraries"
            :key="l.id"
            type="button"
            class="chip"
            :class="{ on: library === l.id }"
            :aria-pressed="library === l.id"
            @click="library = library === l.id ? 0 : l.id"
          >
            {{ l.name }}
          </button>
        </div>

        <div
          class="chips"
          role="group"
          aria-label="Filtri"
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
            v-for="g in genres ?? []"
            :key="g.genre"
            type="button"
            class="chip capitalize"
            :class="{ on: genre === g.genre }"
            :aria-pressed="genre === g.genre"
            @click="genre = genre === g.genre ? '' : g.genre"
          >
            {{ g.genre }} <span class="tabular font-medium opacity-60">{{ g.count }}</span>
          </button>
        </div>
      </div>

      <!-- Results -->
      <section
        v-if="searching"
        class="px-5 pt-8 sm:px-8 lg:px-10"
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
          <CoverTile
            v-for="book in results.items"
            :key="book.id"
            :book="book"
            :to="bookPath(book)"
            :library="tileLibrary(book)"
          />
        </div>
        <div
          v-else
          class="mt-8 max-w-xl"
        >
          <p class="font-display text-2xl text-white">
            Na polici ni nič takega.
          </p>
          <p class="mt-2 text-ink-300">
            Preveri črkovanje, poskusi samo priimek avtorja ali del naslova, ali pa odstrani filtre.
            Kmalu boš knjigo lahko poiskal tudi z opisom ali sliko.
          </p>
          <div class="mt-5 flex flex-wrap gap-2">
            <UButton
              color="neutral"
              variant="soft"
              @click="clearSearch"
            >
              Počisti iskanje
            </UButton>
            <UButton
              to="/search"
              color="neutral"
              variant="ghost"
              icon="i-lucide-sparkles"
            >
              AI iskanje
            </UButton>
          </div>
        </div>
      </section>

      <!-- The wall -->
      <template v-else>
        <section
          v-if="attention.length"
          class="mt-6 grid grid-cols-1 gap-3 px-5 sm:px-8 lg:grid-cols-2 lg:px-10"
          aria-label="Zahteva tvojo pozornost"
        >
          <NuxtLink
            v-for="a in attention"
            :key="a.key"
            :to="a.to"
            class="notice group flex items-center gap-4 rounded-2xl border-2 p-3 pr-5"
            :class="a.tone === 'held' ? 'border-sun/60 bg-sun/10' : 'border-ember/60 bg-ember/10'"
          >
            <div class="w-12 shrink-0">
              <BookCover
                :book="a.book"
                bare
              />
            </div>
            <div class="min-w-0 flex-1">
              <p
                class="font-bold"
                :class="a.tone === 'held' ? 'text-sun' : 'text-ember'"
              >
                {{ a.title }}
              </p>
              <p class="mt-0.5 text-sm text-ink-200">
                {{ a.line }}
              </p>
              <p
                v-if="libraries.length > 1"
                class="mt-0.5 truncate text-xs text-ink-400"
              >
                {{ a.library }}
              </p>
            </div>
            <UIcon
              name="i-lucide-arrow-right"
              class="arrow size-5 shrink-0 text-ink-300"
            />
          </NuxtLink>
        </section>

        <div class="mt-10 flex flex-col gap-10">
          <CoverRail
            v-if="loanRow.length"
            title="Bereš zdaj"
            :count="loanRow.length"
          >
            <template #actions>
              <UButton
                to="/loans"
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
                :to="bookPath(book!)"
                :library="tileLibrary(book!)"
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
              :to="bookPath(book!)"
              :numeral="r.position"
              :library="tileLibrary(book!)"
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
              :to="bookPath(book)"
              :library="tileLibrary(book)"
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
              :to="bookPath(book)"
              :library="tileLibrary(book)"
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
              :to="bookPath(book)"
              :library="tileLibrary(book)"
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
            class="max-w-xl px-5 sm:px-8 lg:px-10"
          >
            <p class="font-display text-2xl text-white">
              Polica je še prazna.
            </p>
            <p class="mt-2 text-ink-300">
              Skrbnik knjižnice še ni vnesel knjig. Ko jih doda, se pojavijo tukaj.
            </p>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.notice { transition: border-color 150ms ease, scale 150ms var(--ease-out-expo); }
.notice .arrow { transition: translate 200ms var(--ease-out-expo); }
.notice:hover .arrow { translate: 3px 0; }
.notice:active { scale: 0.99; }
</style>
