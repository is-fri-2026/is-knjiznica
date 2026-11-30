<script setup lang="ts">
import type { BookDetailDto, CopyDto } from '#shared/types/dto'
import type { DropdownMenuItem } from '@nuxt/ui'

// A logged-out visitor may read any book page (the public catalogue); acting on it needs a login.
const route = useRoute()
const { loggedIn } = useUserSession()
const { $api } = useNuxtApp()
const toast = useToast()
const { libraryId, library, isCurator, isBlocked, refresh: refreshLibrary } = useLibrary()
const bookId = computed(() => Number(route.params.bookId))
const url = computed(() => `/api/libraries/${libraryId.value}/books/${bookId.value}`)

const { data: book, error, refresh } = useApi<BookDetailDto>(() => url.value, { key: computed(() => `book-${libraryId.value}-${bookId.value}`) })
useHead({ title: () => (book.value ? `${book.value.title} · Shelfie` : 'Knjiga · Shelfie') })

const status = computed(() => (book.value ? obiStatus(book.value) : null))
const myQueue = computed(() => book.value?.queue.find(q => q.isMe) ?? null)
const languages: Record<string, string> = { sl: 'slovenščina', en: 'angleščina', de: 'nemščina', hr: 'hrvaščina', sr: 'srbščina', it: 'italijanščina', fr: 'francoščina', es: 'španščina', ru: 'ruščina' }

const busy = ref<string | null>(null)
async function act(key: string, fn: () => Promise<unknown>, success: string) {
  busy.value = key
  try {
    await fn()
    toast.add({ title: success, color: 'success', icon: 'i-lucide-check' })
    await Promise.all([refresh(), refreshLibrary()])
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error', icon: 'i-lucide-circle-alert' })
  }
  finally {
    busy.value = null
  }
}

const reserve = () => act('reserve', () => $api(`${url.value}/reservations`, { method: 'POST' }), 'Dodan si v čakalno vrsto')
const cancel = (id: number) => act(`cancel-${id}`, () => $api(`/api/libraries/${libraryId.value}/reservations/${id}`, { method: 'DELETE' }), 'Rezervacija je preklicana')
const renew = (loanId: number) => act('renew', () => $api(`/api/libraries/${libraryId.value}/loans/${loanId}/renew`, { method: 'POST' }), 'Izposoja je podaljšana')
const checkIn = (loanId: number) => act(`in-${loanId}`, () => $api(`/api/libraries/${libraryId.value}/loans/checkin`, { method: 'POST', body: { loanId } }), 'Izvod je vrnjen')
const setCopy = (copy: CopyDto, body: Record<string, unknown>, msg: string) => act(`copy-${copy.id}`, () => $api(`/api/libraries/${libraryId.value}/copies/${copy.id}`, { method: 'PATCH', body }), msg)
const removeCopy = (copy: CopyDto) => act(`copy-${copy.id}`, () => $api(`/api/libraries/${libraryId.value}/copies/${copy.id}`, { method: 'DELETE' }), `Izvod ${copy.label} je izbrisan`)

// --- curator: add a copy
const newLabel = ref('')
async function addCopy() {
  if (!newLabel.value.trim()) return
  await act('add-copy', () => $api(`${url.value}/copies`, { method: 'POST', body: { label: newLabel.value } }), `Izvod ${newLabel.value.trim().toUpperCase()} je dodan`)
  newLabel.value = ''
}

// --- curator: delete the book
const confirmDelete = ref(false)
async function deleteBook() {
  busy.value = 'delete'
  try {
    await $api(url.value, { method: 'DELETE' })
    toast.add({ title: 'Knjiga je odstranjena iz kataloga', color: 'success' })
    await navigateTo(`/catalog?library=${libraryId.value}`)
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    busy.value = null
    confirmDelete.value = false
  }
}

const copyStatusLabel: Record<CopyDto['status'], string> = { available: 'Na polici', on_loan: 'Izposojen', on_hold: 'Na prevzemu', lost: 'Izgubljen', withdrawn: 'Umaknjen' }
const copyStatusClass: Record<CopyDto['status'], string> = {
  available: 'bg-mint text-ink-950',
  on_loan: 'bg-ink-700 text-ink-50',
  on_hold: 'bg-sky/15 text-sky ring-1 ring-sky/50',
  lost: 'bg-ember/20 text-ember ring-1 ring-ember/50',
  withdrawn: 'bg-ink-800 text-ink-300',
}

function copyMenu(copy: CopyDto): DropdownMenuItem[][] {
  const items: DropdownMenuItem[] = []
  if (copy.status === 'available') {
    items.push({ label: 'Označi kot izgubljen', icon: 'i-lucide-search-x', onSelect: () => setCopy(copy, { status: 'lost' }, `${copy.label} je označen kot izgubljen`) })
    items.push({ label: 'Umakni iz zbirke', icon: 'i-lucide-archive', onSelect: () => setCopy(copy, { status: 'withdrawn' }, `${copy.label} je umaknjen`) })
  }
  if (copy.status === 'lost' || copy.status === 'withdrawn') {
    items.push({ label: 'Vrni na polico', icon: 'i-lucide-undo-2', onSelect: () => setCopy(copy, { status: 'available' }, `${copy.label} je spet na polici`) })
  }
  const danger: DropdownMenuItem[] = copy.status === 'on_loan' || copy.status === 'on_hold'
    ? []
    : [{ label: 'Izbriši izvod', icon: 'i-lucide-trash-2', color: 'error', onSelect: () => removeCopy(copy) }]
  return [items, danger].filter(g => g.length)
}
</script>

<template>
  <div class="book-page relative overflow-x-clip">
    <div
      v-if="error"
      class="p-10"
    >
      <UEmpty
        icon="i-lucide-book-x"
        title="Te knjige ni v katalogu"
        description="Morda je bila odstranjena."
        :actions="[{ label: 'Nazaj na katalog', to: '/catalog' }]"
      />
    </div>

    <div
      v-else-if="book && status"
      class="relative px-5 py-6 sm:px-8 lg:px-10 lg:py-8"
    >
      <UButton
        to="/catalog"
        color="neutral"
        variant="link"
        icon="i-lucide-arrow-left"
        class="-ml-2.5"
      >
        Katalog · {{ book.libraryName }}
      </UButton>

      <div class="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)] xl:gap-14">
        <!-- Cover -->
        <div class="mx-auto w-56 sm:w-64 lg:sticky lg:top-8 lg:mx-0 lg:w-full lg:self-start">
          <div class="cover-float">
            <BookCover :book="book">
              <ObiBand
                :status="status"
                size="lg"
              />
            </BookCover>
          </div>
          <CopyPips
            :available="book.availableCopies"
            :total="book.totalCopies"
            class="mt-5 justify-center lg:justify-start"
          />
        </div>

        <!-- Details -->
        <div class="min-w-0">
          <h1 class="font-display text-4xl leading-[1.05] text-balance text-white sm:text-5xl xl:text-6xl">
            {{ book.title }}
          </h1>
          <p class="mt-3 text-xl text-ink-100">
            {{ book.authors }}
          </p>
          <dl class="mt-5 flex flex-wrap gap-2 text-sm">
            <div
              v-if="book.genre"
              class="meta"
            >
              <dt class="sr-only">
                Žanr
              </dt><dd class="capitalize">
                {{ book.genre }}
              </dd>
            </div>
            <div
              v-if="book.publishedYear"
              class="meta"
            >
              <dt class="sr-only">
                Leto
              </dt><dd class="tabular">
                {{ book.publishedYear }}
              </dd>
            </div>
            <div
              v-if="book.language"
              class="meta"
            >
              <dt class="sr-only">
                Jezik
              </dt><dd>{{ languages[book.language] ?? book.language }}</dd>
            </div>
            <div class="meta">
              <dt class="text-ink-400">
                ISBN
              </dt><dd class="tabular font-mono">
                {{ book.isbn ?? 'brez' }}
              </dd>
            </div>
          </dl>

          <!-- What you can do now -->
          <section
            class="mt-8 max-w-2xl"
            aria-label="Stanje zate"
          >
            <!-- Logged out: availability, and the way to borrow or reserve -->
            <div
              v-if="!loggedIn"
              class="panel"
              :class="book.availableCopies > 0 ? 'border-mint/60 bg-mint/10' : 'border-ink-700 bg-ink-900/70'"
            >
              <p
                class="font-display text-2xl"
                :class="book.availableCopies > 0 ? 'text-mint' : 'text-white'"
              >
                <template v-if="book.availableCopies > 0">
                  Na polici {{ book.availableCopies === 1 ? 'je' : 'so' }} {{ book.availableCopies }} od {{ book.totalCopies }}.
                </template>
                <template v-else>
                  {{ book.totalCopies ? 'Vsi izvodi so izposojeni.' : 'Ta knjiga nima izvoda za izposojo.' }}
                </template>
              </p>
              <p class="mt-2 text-ink-100">
                Knjiga je v knjižnici {{ book.libraryName }}<template v-if="book.queueLength">
                  , v vrsti {{ plural(book.queueLength, ['čaka', 'čakata', 'čakajo', 'čaka']) }} {{ book.queueLength }}
                </template>.
                Za izposojo in rezervacijo se prijavi kot član te knjižnice.
              </p>
              <div class="mt-4 flex flex-wrap gap-3">
                <UButton
                  size="lg"
                  icon="i-lucide-log-in"
                  :to="{ path: '/login', query: { redirect: route.fullPath } }"
                >
                  Prijava
                </UButton>
                <UButton
                  size="lg"
                  color="neutral"
                  variant="soft"
                  to="/register"
                >
                  Nov račun
                </UButton>
              </div>
            </div>

            <!-- Held for you -->
            <div
              v-else-if="myQueue?.status === 'ready'"
              class="panel border-sun bg-sun/10"
            >
              <p class="font-display text-2xl text-sun">
                Izvod te čaka na polici.
              </p>
              <p class="mt-2 text-ink-100">
                Pridržan je zate do <strong>{{ formatWeekday(myQueue.readyUntil!) }}</strong> ({{ relativeDays(myQueue.readyUntil!) }}).
                Vzemi ga s police z oznako
                <strong class="font-mono">{{ book.copies.find(c => c.heldFor?.reservationId === myQueue!.reservationId)?.label }}</strong>
                in ga daj skrbniku v izposojo.
              </p>
              <UButton
                class="mt-4"
                color="neutral"
                variant="soft"
                :loading="busy === `cancel-${myQueue.reservationId}`"
                @click="cancel(myQueue.reservationId)"
              >
                Ne potrebujem več
              </UButton>
            </div>

            <!-- On loan to you -->
            <div
              v-else-if="book.myLoan"
              class="panel"
              :class="daysUntil(book.myLoan.dueAt) < 0 ? 'border-ember bg-ember/10' : 'border-ink-700 bg-ink-900/70'"
            >
              <p
                class="font-display text-2xl"
                :class="daysUntil(book.myLoan.dueAt) < 0 ? 'text-ember' : 'text-white'"
              >
                {{ daysUntil(book.myLoan.dueAt) < 0 ? 'Rok vračila je potekel.' : 'Knjiga je pri tebi.' }}
              </p>
              <p class="mt-2 text-ink-100">
                Izvod <strong class="font-mono">{{ book.myLoan.copyLabel }}</strong>, vrni do <strong>{{ formatWeekday(book.myLoan.dueAt) }}</strong> ({{ relativeDays(book.myLoan.dueAt) }}).
                <template v-if="library">
                  Podaljšano {{ book.myLoan.renewCount }} od {{ library.maxRenewals }}-krat.
                </template>
              </p>
              <div class="mt-4 flex flex-wrap items-center gap-3">
                <UButton
                  :disabled="!book.myLoan.canRenew"
                  :loading="busy === 'renew'"
                  icon="i-lucide-calendar-plus"
                  @click="renew(book.myLoan.id)"
                >
                  Podaljšaj za {{ library?.loanDays ?? '' }} dni
                </UButton>
                <p
                  v-if="book.myLoan.renewBlockedReason"
                  class="text-sm text-ink-300"
                >
                  {{ book.myLoan.renewBlockedReason }}
                </p>
              </div>
            </div>

            <!-- Waiting in the queue -->
            <div
              v-else-if="myQueue"
              class="panel flex items-center gap-6 border-sky/60 bg-sky/10"
            >
              <span
                class="numeral-outline text-[7rem] text-sky"
                aria-hidden="true"
              >{{ myQueue.position }}</span>
              <div>
                <p class="font-display text-2xl text-white">
                  Si {{ myQueue.position }}. v čakalni vrsti.
                </p>
                <p class="mt-1 text-ink-100">
                  Ko bo izvod vrnjen in prideš na vrsto, ga skrbnik pridrži zate {{ library?.holdDays ?? '' }} dni.
                </p>
                <UButton
                  class="mt-4"
                  color="neutral"
                  variant="soft"
                  :loading="busy === `cancel-${myQueue.reservationId}`"
                  @click="cancel(myQueue.reservationId)"
                >
                  Zapusti vrsto
                </UButton>
              </div>
            </div>

            <!-- On the shelf -->
            <div
              v-else-if="book.availableCopies > 0"
              class="panel border-mint/60 bg-mint/10"
            >
              <p class="font-display text-2xl text-mint">
                Na polici {{ book.availableCopies === 1 ? 'je' : 'so' }} {{ book.availableCopies }} od {{ book.totalCopies }}.
              </p>
              <p class="mt-2 text-ink-100">
                Vzemi izvod
                <strong class="font-mono">{{ book.copies.filter(c => c.status === 'available').map(c => c.label).join(', ') }}</strong>
                in ga daj skrbniku v izposojo. Rok bo {{ library?.loanDays ?? '' }} dni.
              </p>
            </div>

            <!-- Everything is out -->
            <div
              v-else
              class="panel border-ink-700 bg-ink-900/70"
            >
              <p class="font-display text-2xl text-white">
                {{ book.totalCopies ? 'Vsi izvodi so izposojeni.' : 'Ta knjiga nima izvoda za izposojo.' }}
              </p>
              <p class="mt-2 text-ink-100">
                <template v-if="book.copies.some(c => c.status === 'on_hold')">
                  Vrnjen izvod je že pridržan za člana, ki je bil prvi v vrsti<template v-if="book.queueLength">
                    , za njim {{ plural(book.queueLength, ['čaka', 'čakata', 'čakajo', 'čaka']) }} še {{ book.queueLength }}
                  </template>.
                  Postavi se v vrsto in Shelfie ti bo izvod pridržal, ko prideš na vrsto.
                </template>
                <template v-else-if="book.queueLength">
                  V vrsti {{ plural(book.queueLength, ['čaka', 'čakata', 'čakajo', 'čaka']) }} {{ book.queueLength }}. Postavi se v vrsto in Shelfie ti bo izvod pridržal, ko prideš na vrsto.
                </template>
                <template v-else>
                  Nihče še ne čaka. Rezerviraj in vrnjen izvod bo pridržan zate.
                </template>
              </p>
              <div class="mt-4 flex flex-wrap items-center gap-3">
                <UButton
                  size="lg"
                  :disabled="!!book.reserveBlockedReason"
                  :loading="busy === 'reserve'"
                  icon="i-lucide-bookmark-plus"
                  @click="reserve"
                >
                  Rezerviraj
                </UButton>
                <p
                  v-if="book.reserveBlockedReason"
                  class="text-sm text-ink-300"
                >
                  {{ book.reserveBlockedReason }}
                </p>
              </div>
            </div>
            <p
              v-if="isBlocked"
              class="mt-3 text-sm text-ember"
            >
              Tvoje članstvo je blokirano: katalog vidiš, izposojati, rezervirati in podaljševati pa ne moreš.
            </p>
          </section>

          <section
            v-if="book.description"
            class="mt-10 max-w-[68ch]"
          >
            <h2 class="font-display text-xl text-white">
              O knjigi
            </h2>
            <p class="mt-3 leading-relaxed whitespace-pre-line text-ink-100">
              {{ book.description }}
            </p>
          </section>

          <!-- Copies -->
          <section class="mt-10">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <h2 class="font-display text-xl text-white">
                Izvodi <span class="font-sans text-sm font-medium text-ink-400 tabular">{{ book.copies.length }}</span>
              </h2>
              <form
                v-if="isCurator"
                class="flex items-center gap-2"
                @submit.prevent="addCopy"
              >
                <UInput
                  v-model="newLabel"
                  placeholder="Oznaka, npr. D-004"
                  class="w-44"
                  :ui="{ base: 'font-mono uppercase placeholder:normal-case placeholder:font-sans' }"
                  aria-label="Oznaka novega izvoda"
                />
                <UButton
                  type="submit"
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="soft"
                  :loading="busy === 'add-copy'"
                  :disabled="!newLabel.trim()"
                >
                  Dodaj izvod
                </UButton>
              </form>
            </div>
            <ul class="mt-4 divide-y-2 divide-ink-800 rounded-xl border-2 border-ink-800 bg-ink-900/60">
              <li
                v-for="copy in book.copies"
                :key="copy.id"
                class="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-4 py-3"
              >
                <span class="tabular w-16 font-mono font-medium text-white sm:w-20">{{ copy.label }}</span>
                <span
                  class="w-fit rounded-md px-2 py-0.5 text-xs font-bold"
                  :class="copyStatusClass[copy.status]"
                >{{ copyStatusLabel[copy.status] }}</span>
                <span class="col-span-full row-start-2 min-w-0 text-sm text-ink-200 sm:col-span-1 sm:col-start-3 sm:row-start-1">
                  <template v-if="copy.loan">
                    {{ copy.loan.userName }} · vrne do <span :class="copy.loan.overdue ? 'font-bold text-ember' : ''">{{ formatShort(copy.loan.dueAt) }}</span><span
                      v-if="copy.loan.overdue"
                      class="text-ember"
                    > (zamuda)</span>
                  </template>
                  <template v-else-if="copy.heldFor">
                    pridržan za {{ copy.heldFor.userName }} do {{ formatShort(copy.heldFor.readyUntil) }}
                  </template>
                  <template v-else-if="copy.note">{{ copy.note }}</template>
                </span>
                <div
                  v-if="isCurator"
                  class="col-start-4 row-start-1 flex items-center justify-end gap-1"
                >
                  <UButton
                    v-if="copy.loan"
                    size="sm"
                    color="neutral"
                    variant="soft"
                    icon="i-lucide-undo-2"
                    :loading="busy === `in-${copy.loan.id}`"
                    @click="checkIn(copy.loan.id)"
                  >
                    Vrni
                  </UButton>
                  <UButton
                    v-else-if="copy.status === 'available' || copy.status === 'on_hold'"
                    size="sm"
                    color="neutral"
                    variant="soft"
                    icon="i-lucide-arrow-right-left"
                    :to="{ path: libraryPath(libraryId, '/desk'), query: { copy: copy.label } }"
                  >
                    Izposodi
                  </UButton>
                  <UDropdownMenu
                    v-if="copyMenu(copy).length"
                    :items="copyMenu(copy)"
                  >
                    <UButton
                      size="sm"
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-ellipsis"
                      :aria-label="`Možnosti za ${copy.label}`"
                      :loading="busy === `copy-${copy.id}`"
                    />
                  </UDropdownMenu>
                </div>
              </li>
              <li
                v-if="!book.copies.length"
                class="px-4 py-6 text-sm text-ink-300"
              >
                Ta knjiga še nima izvodov.<template v-if="isCurator">
                  Dodaj prvega z oznako z nalepke.
                </template>
              </li>
            </ul>
          </section>

          <!-- Queue -->
          <section
            v-if="book.queue.length"
            class="mt-10"
          >
            <h2 class="font-display text-xl text-white">
              Čakalna vrsta
            </h2>
            <ol class="mt-4 flex flex-wrap gap-3">
              <li
                v-for="q in book.queue"
                :key="q.reservationId"
                class="flex items-center gap-3 rounded-xl border-2 px-4 py-3"
                :class="q.status === 'ready' ? 'border-sun/70 bg-sun/10' : q.isMe ? 'border-sakura-400 bg-sakura-500/10' : 'border-ink-800 bg-ink-900/60'"
              >
                <span
                  v-if="q.status === 'waiting'"
                  class="numeral-outline text-5xl"
                  :class="q.isMe ? 'text-sakura-400' : 'text-ink-400'"
                >{{ q.position }}</span>
                <UIcon
                  v-else
                  name="i-lucide-hand-helping"
                  class="size-8 text-sun"
                />
                <span class="text-sm">
                  <span class="block font-bold text-white">{{ q.isMe ? 'Ti' : q.userName ?? 'Član' }}</span>
                  <span class="block text-ink-300">{{ q.status === 'ready' ? `prevzem do ${formatShort(q.readyUntil!)}` : `od ${formatShort(q.createdAt)}` }}</span>
                </span>
                <UButton
                  v-if="isCurator && !q.isMe"
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-x"
                  :aria-label="`Prekliči rezervacijo: ${q.userName}`"
                  :loading="busy === `cancel-${q.reservationId}`"
                  @click="cancel(q.reservationId)"
                />
              </li>
            </ol>
          </section>

          <!-- Curator tools -->
          <section
            v-if="isCurator"
            class="mt-12 flex flex-wrap gap-3 border-t-2 border-ink-800 pt-6"
          >
            <UButton
              :to="libraryPath(libraryId, `/books/${book.id}/edit`)"
              color="neutral"
              variant="soft"
              icon="i-lucide-pencil"
            >
              Uredi knjigo
            </UButton>
            <UButton
              color="error"
              variant="ghost"
              icon="i-lucide-trash-2"
              @click="confirmDelete = true"
            >
              Odstrani iz kataloga
            </UButton>
          </section>
        </div>
      </div>
    </div>

    <div
      v-else
      class="grid grid-cols-1 gap-10 px-5 py-14 sm:px-8 lg:grid-cols-[320px_1fr] lg:px-10"
    >
      <USkeleton class="aspect-[2/3] w-64 rounded-lg lg:w-full" />
      <div class="space-y-4">
        <USkeleton class="h-14 w-3/4" /><USkeleton class="h-6 w-1/3" /><USkeleton class="mt-8 h-36 max-w-2xl" />
      </div>
    </div>

    <UModal
      v-model:open="confirmDelete"
      title="Odstrani knjigo iz kataloga?"
      :description="book ? `»${book.title}« in vsi njeni izvodi bodo izbrisani. Knjige z zgodovino izposoj ni mogoče izbrisati; njene izvode raje umakni.` : ''"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            @click="confirmDelete = false"
          >
            Prekliči
          </UButton>
          <UButton
            color="error"
            :loading="busy === 'delete'"
            @click="deleteBook"
          >
            Odstrani
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>

<style scoped>
.cover-float { filter: drop-shadow(0 26px 34px rgb(0 0 0 / 0.55)); }
.meta {
  display: inline-flex; gap: 0.4rem; align-items: center;
  border: 2px solid var(--color-ink-700); border-radius: 0.5rem; padding: 0.2rem 0.6rem;
  color: var(--color-ink-100); background: color-mix(in oklab, var(--color-ink-950) 60%, transparent);
}
.panel { border-width: 2px; border-radius: 1rem; padding: 1.25rem 1.5rem; }
</style>
