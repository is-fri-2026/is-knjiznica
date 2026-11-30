<script setup lang="ts">
import type { LoanDto, ReservationDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'

/** Stories 4–6 across libraries: my loans, my queues and my history, everywhere I am a member. */
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Moje izposoje · Shelfie' })

const route = useRoute()
const router = useRouter()
const { $api } = useNuxtApp()
const toast = useToast()
const { data: me, refresh: refreshMe } = useMe()
const libraries = computed(() => me.value?.libraries ?? [])
const libraryOf = (id: number) => libraries.value.find(l => l.id === id)

const library = ref(Number(route.query.library) || 0)
watch(library, () => router.replace({ query: library.value ? { library: String(library.value) } : {} }))
const scope = computed(() => (library.value ? { library: library.value } : {}))
const many = computed(() => libraries.value.length > 1 && !library.value)

const { data: active, refresh: refreshActive, status: activeStatus } = useApi<Page<LoanDto>>('/api/me/loans', { query: computed(() => ({ filter: 'active', pageSize: 50, ...scope.value })) })
const { data: open, refresh: refreshOpen } = useApi<Page<ReservationDto>>('/api/me/reservations', { query: computed(() => ({ filter: 'open', pageSize: 50, ...scope.value })) })
const { data: history } = useApi<Page<LoanDto>>('/api/me/loans', { query: computed(() => ({ filter: 'returned', pageSize: 30, ...scope.value })), lazy: true })
const { data: closed } = useApi<Page<ReservationDto>>('/api/me/reservations', { query: computed(() => ({ filter: 'closed', pageSize: 30, ...scope.value })), lazy: true })

const ready = computed(() => open.value?.items.filter(r => r.status === 'ready') ?? [])
const waiting = computed(() => open.value?.items.filter(r => r.status === 'waiting') ?? [])
const busy = ref<string | null>(null)

async function act(key: string, fn: () => Promise<unknown>, msg: string) {
  busy.value = key
  try {
    await fn()
    toast.add({ title: msg, color: 'success', icon: 'i-lucide-check' })
    await Promise.all([refreshActive(), refreshOpen(), refreshMe()])
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error', icon: 'i-lucide-circle-alert' })
  }
  finally {
    busy.value = null
  }
}
const renew = (l: LoanDto) => act(`renew-${l.id}`, () => $api(`/api/libraries/${l.libraryId}/loans/${l.id}/renew`, { method: 'POST' }), `»${l.book.title}« je podaljšana`)
const cancel = (r: ReservationDto) => act(`cancel-${r.id}`, () => $api(`/api/libraries/${r.libraryId}/reservations/${r.id}`, { method: 'DELETE' }), 'Rezervacija je preklicana')

const reservationStatus: Record<ReservationDto['status'], string> = { waiting: 'čaka', ready: 'pripravljena', fulfilled: 'prevzeta', cancelled: 'preklicana', expired: 'potekla' }
const bookPath = (libraryId: number, bookId: number) => `/libraries/${libraryId}/books/${bookId}`
const rules = computed(() => (library.value ? libraryOf(library.value) : libraries.value.length === 1 ? libraries.value[0] : null))
</script>

<template>
  <div class="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <h1 class="font-display text-4xl text-white sm:text-5xl">
      Moje izposoje
    </h1>
    <p
      v-if="rules"
      class="mt-3 max-w-2xl text-ink-300"
    >
      V {{ rules.name }} imaš lahko hkrati {{ rules.maxLoans }} {{ plural(rules.maxLoans, ['knjigo', 'knjigi', 'knjige', 'knjig']) }} za {{ rules.loanDays }} dni;
      vsako lahko podaljšaš {{ rules.maxRenewals }}-krat, če nihče ne čaka nanjo.
    </p>
    <p
      v-else
      class="mt-3 max-w-2xl text-ink-300"
    >
      Izposoje iz vseh tvojih knjižnic. Vsaka knjižnica ima svoja pravila za rok in podaljšanje.
    </p>

    <div
      v-if="libraries.length > 1"
      class="chips mt-6"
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

    <!-- Ready for pick-up: the one yellow thing in the app -->
    <section
      v-if="ready.length"
      class="mt-8 space-y-3"
      aria-label="Čaka te na polici"
    >
      <NuxtLink
        v-for="r in ready"
        :key="r.id"
        :to="bookPath(r.libraryId, r.book.id)"
        class="ready flex items-center gap-4 rounded-2xl bg-sun px-4 py-3 text-ink-950 sm:gap-5 sm:px-5 sm:py-4"
      >
        <div class="w-12 shrink-0 sm:w-14">
          <BookCover
            :book="r.book"
            bare
          />
        </div>
        <div class="min-w-0 flex-1">
          <p class="font-display text-xl leading-tight sm:text-2xl">
            {{ r.book.title }} te čaka.
          </p>
          <p class="mt-1 text-sm font-medium sm:text-base">
            Izvod <strong class="font-mono">{{ r.copyLabel }}</strong> je pridržan do {{ formatWeekday(r.readyUntil!) }} ({{ relativeDays(r.readyUntil!) }}). Daj ga skrbniku v izposojo.
          </p>
          <p
            v-if="many"
            class="mt-0.5 truncate text-sm"
          >
            {{ libraryOf(r.libraryId)?.name }}
          </p>
        </div>
        <UIcon
          name="i-lucide-arrow-right"
          class="arrow size-6 shrink-0 max-sm:hidden"
        />
      </NuxtLink>
    </section>

    <UTabs
      class="mt-10"
      :items="[
        { label: `Izposojeno (${active?.total ?? 0})`, slot: 'loans' as const },
        { label: `V vrsti (${waiting.length})`, slot: 'queue' as const },
        { label: 'Zgodovina', slot: 'history' as const },
      ]"
      variant="link"
      :ui="{ list: 'border-b-2 border-ink-800', trigger: 'text-base font-bold' }"
    >
      <template #loans>
        <div
          v-if="activeStatus === 'pending' && !active"
          class="mt-6 space-y-3"
        >
          <USkeleton
            v-for="i in 2"
            :key="i"
            class="h-28 rounded-xl"
          />
        </div>
        <ul
          v-else-if="active?.items.length"
          class="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2"
        >
          <li
            v-for="l in active.items"
            :key="l.id"
            class="flex gap-4 rounded-2xl border-2 p-4 sm:gap-5"
            :class="l.overdue ? 'border-ember/60 bg-ember/10' : 'border-ink-800 bg-ink-900'"
          >
            <NuxtLink
              :to="bookPath(l.libraryId, l.book.id)"
              class="w-16 shrink-0 sm:w-24"
            >
              <BookCover
                :book="l.book"
                bare
              />
            </NuxtLink>
            <div class="flex min-w-0 flex-1 flex-col">
              <NuxtLink
                :to="bookPath(l.libraryId, l.book.id)"
                class="font-display text-lg leading-tight break-words text-white hover:text-sakura-300 sm:text-xl"
              >
                {{ l.book.title }}
              </NuxtLink>
              <p class="mt-1 truncate text-sm text-ink-300">
                {{ l.book.authors }} · izvod <span class="font-mono text-ink-100">{{ l.copyLabel }}</span>
              </p>
              <p
                v-if="many"
                class="truncate text-xs text-ink-400"
              >
                {{ libraryOf(l.libraryId)?.name }}
              </p>
              <div class="mt-3">
                <DueBar
                  :checked-out-at="l.checkedOutAt"
                  :due-at="l.dueAt"
                />
              </div>
              <div class="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-3">
                <UButton
                  size="sm"
                  icon="i-lucide-calendar-plus"
                  :disabled="!l.canRenew"
                  :loading="busy === `renew-${l.id}`"
                  @click="renew(l)"
                >
                  Podaljšaj
                </UButton>
                <span class="text-xs text-ink-400">{{ l.renewCount }}/{{ libraryOf(l.libraryId)?.maxRenewals ?? '?' }} podaljšanj</span>
                <span
                  v-if="l.renewBlockedReason"
                  class="basis-full text-xs text-ink-300"
                >{{ l.renewBlockedReason }}</span>
              </div>
            </div>
          </li>
        </ul>
        <div
          v-else
          class="mt-6 max-w-xl"
        >
          <p class="font-display text-xl text-white">
            Trenutno nimaš izposojenih knjig.
          </p>
          <p class="mt-2 text-ink-300">
            Poišči knjigo v katalogu; ko jo vzameš s police, ti jo skrbnik izposodi in rok se pojavi tukaj.
          </p>
          <UButton
            to="/catalog"
            class="mt-4"
            color="neutral"
            variant="soft"
          >
            V katalog
          </UButton>
        </div>
      </template>

      <template #queue>
        <ul
          v-if="waiting.length"
          class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <li
            v-for="r in waiting"
            :key="r.id"
            class="flex items-center gap-4 overflow-hidden rounded-2xl border-2 border-ink-800 bg-ink-900 p-4"
          >
            <span
              class="numeral-outline w-14 shrink-0 text-center text-[4.5rem] text-sky"
              aria-hidden="true"
            >{{ r.position }}</span>
            <div class="min-w-0 flex-1">
              <NuxtLink
                :to="bookPath(r.libraryId, r.book.id)"
                class="font-display line-clamp-2 text-lg leading-tight text-white hover:text-sakura-300"
              >
                {{ r.book.title }}
              </NuxtLink>
              <p class="mt-1 text-sm text-ink-300">
                {{ r.position }}. v vrsti · od {{ formatShort(r.createdAt) }}
              </p>
              <p
                v-if="many"
                class="truncate text-xs text-ink-400"
              >
                {{ libraryOf(r.libraryId)?.name }}
              </p>
              <UButton
                class="mt-3"
                size="xs"
                color="neutral"
                variant="soft"
                :loading="busy === `cancel-${r.id}`"
                @click="cancel(r)"
              >
                Zapusti vrsto
              </UButton>
            </div>
          </li>
        </ul>
        <p
          v-else
          class="mt-6 max-w-xl text-ink-300"
        >
          Nisi v nobeni čakalni vrsti. Ko so vsi izvodi knjige izposojeni, jo na njeni strani lahko rezerviraš.
        </p>
      </template>

      <template #history>
        <div class="mt-6 grid grid-cols-1 gap-10 xl:grid-cols-2">
          <section>
            <h2 class="font-display text-lg text-white">
              Vrnjene knjige
            </h2>
            <ul
              v-if="history?.items.length"
              class="mt-3 divide-y-2 divide-ink-800 rounded-xl border-2 border-ink-800"
            >
              <li
                v-for="l in history.items"
                :key="l.id"
                class="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <NuxtLink
                  :to="bookPath(l.libraryId, l.book.id)"
                  class="min-w-0 truncate font-bold text-white hover:text-sakura-300"
                >{{ l.book.title }}</NuxtLink>
                <span class="tabular shrink-0 font-mono text-ink-300">{{ formatShort(l.checkedOutAt) }} – {{ formatShort(l.returnedAt!) }}</span>
              </li>
            </ul>
            <p
              v-else
              class="mt-3 text-sm text-ink-400"
            >
              Še nič.
            </p>
          </section>
          <section>
            <h2 class="font-display text-lg text-white">
              Zaključene rezervacije
            </h2>
            <ul
              v-if="closed?.items.length"
              class="mt-3 divide-y-2 divide-ink-800 rounded-xl border-2 border-ink-800"
            >
              <li
                v-for="r in closed.items"
                :key="r.id"
                class="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <NuxtLink
                  :to="bookPath(r.libraryId, r.book.id)"
                  class="min-w-0 truncate font-bold text-white hover:text-sakura-300"
                >{{ r.book.title }}</NuxtLink>
                <span class="shrink-0 text-ink-300">{{ reservationStatus[r.status] }} · <span class="tabular font-mono">{{ formatShort(r.closedAt ?? r.createdAt) }}</span></span>
              </li>
            </ul>
            <p
              v-else
              class="mt-3 text-sm text-ink-400"
            >
              Še nič.
            </p>
          </section>
        </div>
      </template>
    </UTabs>
  </div>
</template>

<style scoped>
.ready { transition: scale 150ms var(--ease-out-expo); }
.ready:active { scale: 0.99; }
.ready .arrow { transition: translate 200ms var(--ease-out-expo); }
.ready:hover .arrow { translate: 3px 0; }
</style>
