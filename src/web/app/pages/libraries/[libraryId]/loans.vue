<script setup lang="ts">
import type { LoanDto, ReservationDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Moje izposoje · Shelfie' })

const { $api } = useNuxtApp()
const toast = useToast()
const { libraryId, library, refresh: refreshLibrary } = useLibrary()
const base = computed(() => `/api/libraries/${libraryId.value}`)

const { data: active, refresh: refreshActive, status: activeStatus } = useApi<Page<LoanDto>>(() => `${base.value}/loans`, { query: { filter: 'active', pageSize: 50 } })
const { data: open, refresh: refreshOpen } = useApi<Page<ReservationDto>>(() => `${base.value}/reservations`, { query: { filter: 'open', pageSize: 50 } })
const { data: history } = useApi<Page<LoanDto>>(() => `${base.value}/loans`, { query: { filter: 'returned', pageSize: 30 }, lazy: true })
const { data: closed } = useApi<Page<ReservationDto>>(() => `${base.value}/reservations`, { query: { filter: 'closed', pageSize: 30 }, lazy: true })

const ready = computed(() => open.value?.items.filter(r => r.status === 'ready') ?? [])
const waiting = computed(() => open.value?.items.filter(r => r.status === 'waiting') ?? [])
const busy = ref<string | null>(null)

async function act(key: string, fn: () => Promise<unknown>, msg: string) {
  busy.value = key
  try {
    await fn()
    toast.add({ title: msg, color: 'success', icon: 'i-lucide-check' })
    await Promise.all([refreshActive(), refreshOpen(), refreshLibrary()])
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error', icon: 'i-lucide-circle-alert' })
  }
  finally {
    busy.value = null
  }
}
const renew = (l: LoanDto) => act(`renew-${l.id}`, () => $api(`${base.value}/loans/${l.id}/renew`, { method: 'POST' }), `»${l.book.title}« je podaljšana`)
const cancel = (r: ReservationDto) => act(`cancel-${r.id}`, () => $api(`${base.value}/reservations/${r.id}`, { method: 'DELETE' }), 'Rezervacija je preklicana')

const reservationStatus: Record<ReservationDto['status'], string> = { waiting: 'čaka', ready: 'pripravljena', fulfilled: 'prevzeta', cancelled: 'preklicana', expired: 'potekla' }
const bookPath = (id: number) => libraryPath(libraryId.value, `/books/${id}`)
</script>

<template>
  <div class="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <h1 class="font-display text-4xl text-white sm:text-5xl">
      Moje izposoje
    </h1>
    <p
      v-if="library"
      class="mt-3 max-w-2xl text-ink-300"
    >
      V {{ library.name }} imaš lahko hkrati {{ library.maxLoans }} {{ plural(library.maxLoans, ['knjigo', 'knjigi', 'knjige', 'knjig']) }} za {{ library.loanDays }} dni;
      vsako lahko podaljšaš {{ library.maxRenewals }}-krat, če nihče ne čaka nanjo.
    </p>

    <!-- Ready for pick-up: the one yellow thing in the app -->
    <section
      v-if="ready.length"
      class="mt-8 space-y-3"
      aria-label="Čaka te na polici"
    >
      <NuxtLink
        v-for="r in ready"
        :key="r.id"
        :to="bookPath(r.book.id)"
        class="flex items-center gap-5 rounded-2xl border-2 border-sun bg-sun px-5 py-4 text-ink-950 transition-transform hover:-translate-y-0.5"
      >
        <div class="w-14 shrink-0">
          <BookCover
            :book="{ id: r.book.id, title: r.book.title, authors: r.book.authors, genre: r.book.genre }"
            bare
          />
        </div>
        <div class="min-w-0 flex-1">
          <p class="font-display text-2xl leading-tight">
            {{ r.book.title }} te čaka.
          </p>
          <p class="mt-1 font-medium">
            Izvod <strong class="font-mono">{{ r.copyLabel }}</strong> je pridržan do {{ formatWeekday(r.readyUntil!) }} ({{ relativeDays(r.readyUntil!) }}). Daj ga skrbniku v izposojo.
          </p>
        </div>
        <UIcon
          name="i-lucide-arrow-right"
          class="size-6 shrink-0 max-sm:hidden"
        />
      </NuxtLink>
    </section>

    <UTabs
      class="mt-10"
      :items="[
        { label: `Izposojeno (${active?.total ?? 0})`, slot: 'loans' as const, icon: 'i-lucide-book-open' },
        { label: `V vrsti (${waiting.length})`, slot: 'queue' as const, icon: 'i-lucide-list-ordered' },
        { label: 'Zgodovina', slot: 'history' as const, icon: 'i-lucide-history' },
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
            class="flex gap-5 rounded-2xl border-2 p-4"
            :class="l.overdue ? 'border-ember/70 bg-ember/10' : 'border-ink-800 bg-ink-900/60'"
          >
            <NuxtLink
              :to="bookPath(l.book.id)"
              class="w-20 shrink-0 sm:w-24"
            >
              <BookCover
                :book="{ id: l.book.id, title: l.book.title, authors: l.book.authors, genre: l.book.genre }"
                bare
              />
            </NuxtLink>
            <div class="flex min-w-0 flex-1 flex-col">
              <NuxtLink
                :to="bookPath(l.book.id)"
                class="font-display text-xl leading-tight text-white hover:text-sakura-300"
              >
                {{ l.book.title }}
              </NuxtLink>
              <p class="mt-1 truncate text-sm text-ink-300">
                {{ l.book.authors }} · izvod <span class="font-mono text-ink-100">{{ l.copyLabel }}</span>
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
                <span class="text-xs text-ink-400">{{ l.renewCount }}/{{ library?.maxRenewals ?? '?' }} podaljšanj</span>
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
          class="mt-6 max-w-xl rounded-2xl border-2 border-dashed border-ink-700 p-6"
        >
          <p class="font-display text-xl text-white">
            Trenutno nimaš izposojenih knjig.
          </p>
          <p class="mt-2 text-ink-300">
            Poišči knjigo v katalogu; ko jo vzameš s police, ti jo skrbnik izposodi in rok se pojavi tukaj.
          </p>
          <UButton
            :to="libraryPath(libraryId)"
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
            class="relative flex items-center gap-4 overflow-hidden rounded-2xl border-2 border-ink-800 bg-ink-900/60 p-4"
          >
            <span
              class="numeral-outline w-16 shrink-0 text-center text-[5.5rem] text-sky"
              aria-hidden="true"
            >{{ r.position }}</span>
            <div class="min-w-0 flex-1">
              <NuxtLink
                :to="bookPath(r.book.id)"
                class="font-display line-clamp-2 text-lg leading-tight text-white hover:text-sakura-300"
              >
                {{ r.book.title }}
              </NuxtLink>
              <p class="mt-1 text-sm text-ink-300">
                {{ r.position }}. v vrsti · od {{ formatShort(r.createdAt) }}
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
                  :to="bookPath(l.book.id)"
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
                  :to="bookPath(r.book.id)"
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
