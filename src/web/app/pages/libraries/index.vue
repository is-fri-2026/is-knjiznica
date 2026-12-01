<script setup lang="ts">
import type { LibraryDirectoryEntryDto, LibraryRequestDto } from '#shared/types/dto'
import { roleLabels } from '#shared/utils/roles'
import { groupLibraries, type LibrarySort } from '~/utils/library-directory'

useHead({ title: 'Knjižnice · Shelfie' })

const route = useRoute()
const { loggedIn } = useUserSession()
const { $api } = useNuxtApp()
const toast = useToast()
const { data: me, refresh } = useMe()
const siteAdmin = computed(() => me.value?.user.siteAdmin ?? false)
const myLibraries = computed(() => new Map(me.value?.libraries.map(l => [l.id, l])))
const mine = computed(() => loggedIn.value && route.query.view === 'mine')
const sort = ref<LibrarySort>('name')
const sortOptions = [
  { label: 'Imenu (A–Ž)', value: 'name' },
  { label: 'Številu knjig', value: 'books' },
]

const { data: directory, refresh: refreshDirectory, status, error } = useApi<LibraryDirectoryEntryDto[]>('/api/library-directory', {
  key: 'library-directory',
  watch: [loggedIn],
})
const libraries = computed(() => (directory.value ?? []).filter(l => !mine.value || l.myMembership))
const groups = computed(() => groupLibraries(libraries.value.map(l => ({ ...l, summary: myLibraries.value.get(l.id) })), sort.value))

const { data: myRequests, refresh: refreshMine } = useApi<LibraryRequestDto[]>('/api/library-requests', {
  key: 'my-library-requests',
  query: { mine: 'true' },
  immediate: loggedIn.value,
})
const myLatest = computed(() => {
  const r = myRequests.value?.[0]
  return loggedIn.value && r && r.status !== 'approved' ? r : null
})

const { data: pending, refresh: refreshPending, execute: loadPending } = useApi<LibraryRequestDto[]>('/api/library-requests', {
  key: 'pending-library-requests',
  query: { status: 'pending' },
  immediate: false,
})
watch(siteAdmin, (yes) => {
  if (yes) loadPending()
}, { immediate: true })

const busy = ref<string | null>(null)
async function act(key: string, run: () => Promise<unknown>, done: string, after: () => Promise<unknown>) {
  busy.value = key
  try {
    await run()
    toast.add({ title: done, color: 'success', icon: 'i-lucide-check' })
    await after()
  }
  catch (e) {
    toast.add({ title: 'Ni uspelo', description: problemMessage(e), color: 'error' })
  }
  finally {
    busy.value = null
  }
}

const join = (l: LibraryDirectoryEntryDto) => act(`join-${l.id}`, () => $api(`/api/libraries/${l.id}/membership-requests`, { method: 'POST' }), `Prošnja za članstvo v »${l.name}« je poslana`, refreshDirectory)
const withdrawJoin = (l: LibraryDirectoryEntryDto) => act(`join-${l.id}`, () => $api(`/api/libraries/${l.id}/membership-requests/${me.value?.user.id}`, { method: 'DELETE' }), 'Prošnja je umaknjena', refreshDirectory)
const withdrawProposal = (r: LibraryRequestDto) => act(`mine-${r.id}`, () => $api(`/api/library-requests/${r.id}`, { method: 'DELETE' }), 'Prošnja je umaknjena', refreshMine)

const rejecting = ref<number | null>(null)
const note = ref('')
const approve = (r: LibraryRequestDto) => act(`review-${r.id}`, () => $api(`/api/library-requests/${r.id}/approve`, { method: 'POST' }), `Knjižnica »${r.name}« je ustanovljena`, () => {
  clearNuxtData('catalog-libraries')
  return Promise.all([refreshPending(), refreshDirectory(), refresh(), refreshMine()])
})
const reject = (r: LibraryRequestDto) => act(`review-${r.id}`, () => $api(`/api/library-requests/${r.id}/reject`, { method: 'POST', body: { note: note.value } }), `Prošnja za »${r.name}« je zavrnjena`, async () => {
  rejecting.value = null
  note.value = ''
  await Promise.all([refreshPending(), refresh(), refreshMine()])
})

const date = (iso: string) => new Date(iso).toLocaleDateString('sl-SI', { day: 'numeric', month: 'long', year: 'numeric' })
const counts = (l: { bookCount: number, memberCount: number }) =>
  `${l.bookCount} ${plural(l.bookCount, ['naslov', 'naslova', 'naslovi', 'naslovov'])} · ${l.memberCount} ${plural(l.memberCount, ['član', 'člana', 'člani', 'članov'])}`
</script>

<template>
  <div class="page medium">
    <PageHead title="Knjižnice">
      <template #actions>
        <UButton
          to="/libraries/new"
          variant="outline"
          icon="i-lucide-plus"
        >
          {{ siteAdmin ? 'Nova knjižnica' : 'Zaprosi za novo knjižnico' }}
        </UButton>
      </template>
    </PageHead>

    <section
      v-if="siteAdmin && pending?.length"
      class="review"
      aria-labelledby="review-title"
    >
      <h2
        id="review-title"
        class="section-title"
      >
        Prošnje za nove knjižnice <span class="tally">{{ pending.length }}</span>
      </h2>
      <p class="mt-1 text-sm text-ink-300">
        Ob odobritvi postane oseba, ki je oddala prošnjo, administrator nove knjižnice.
      </p>
      <ul class="mt-4 divide-y divide-brass-900">
        <li
          v-for="r in pending"
          :key="r.id"
          class="py-4"
        >
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 class="text-lg font-semibold text-ink-50">
              {{ r.name }}
            </h3>
            <p class="text-sm text-ink-300">
              {{ r.requestedBy.name }} · {{ r.requestedBy.email }} · {{ date(r.createdAt) }}
            </p>
          </div>
          <p class="mt-2 text-ink-100">
            {{ r.reason }}
          </p>
          <p
            v-if="r.description"
            class="mt-1 text-sm text-ink-300"
          >
            Opis: {{ r.description }}
          </p>
          <p class="mt-1 text-sm text-ink-400">
            Izposoja {{ r.loanDays }} dni · največ {{ r.maxLoans }} hkrati · {{ r.maxRenewals }} podaljšanj · prevzem v {{ r.holdDays }} dneh
          </p>
          <div
            v-if="rejecting === r.id"
            class="mt-3 max-w-xl space-y-2"
          >
            <UTextarea
              v-model="note"
              :rows="2"
              autoresize
              class="w-full"
              placeholder="Razlog za zavrnitev (neobvezno)"
              aria-label="Opomba ob zavrnitvi"
            />
            <div class="flex flex-wrap gap-2">
              <UButton
                color="error"
                :loading="busy === `review-${r.id}`"
                @click="reject(r)"
              >
                Zavrni prošnjo
              </UButton>
              <UButton
                color="neutral"
                variant="ghost"
                @click="rejecting = null"
              >
                Prekliči
              </UButton>
            </div>
          </div>
          <div
            v-else
            class="mt-3 flex flex-wrap gap-2"
          >
            <UButton
              icon="i-lucide-check"
              :loading="busy === `review-${r.id}`"
              @click="approve(r)"
            >
              Odobri in ustanovi
            </UButton>
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-x"
              @click="rejecting = r.id; note = ''"
            >
              Zavrni
            </UButton>
          </div>
        </li>
      </ul>
    </section>

    <UAlert
      v-if="myLatest"
      class="mb-10"
      :color="myLatest.status === 'pending' ? 'primary' : 'warning'"
      variant="subtle"
      :icon="myLatest.status === 'pending' ? 'i-lucide-hourglass' : 'i-lucide-circle-x'"
      :title="myLatest.status === 'pending' ? `Prošnja za »${myLatest.name}« čaka na odobritev` : `Prošnja za »${myLatest.name}« je zavrnjena`"
      :description="myLatest.status === 'pending' ? 'Ko skrbnik Shelfieja odobri prošnjo, postaneš administrator nove knjižnice.' : (myLatest.decisionNote ?? 'Lahko pošlješ novo prošnjo.')"
      :actions="myLatest.status === 'pending' ? [{ label: 'Umakni prošnjo', color: 'neutral', variant: 'outline', loading: busy === `mine-${myLatest.id}`, onClick: () => withdrawProposal(myLatest!) }] : undefined"
    />

    <section aria-label="Seznam knjižnic">
      <div class="directory-controls">
        <nav
          v-if="loggedIn"
          aria-label="Pogled knjižnic"
          class="flex flex-wrap gap-2"
        >
          <UButton
            to="/libraries"
            :variant="mine ? 'ghost' : 'soft'"
            :aria-current="mine ? undefined : 'page'"
          >
            Vse knjižnice
          </UButton>
          <UButton
            to="/libraries?view=mine"
            :variant="mine ? 'soft' : 'ghost'"
            :aria-current="mine ? 'page' : undefined"
          >
            Moje knjižnice
          </UButton>
        </nav>
        <UFormField
          label="Razvrsti po"
          class="directory-sort"
        >
          <USelect
            v-model="sort"
            :items="sortOptions"
            :content="{ bodyLock: false }"
            class="w-42"
          />
        </UFormField>
      </div>

      <div
        v-if="error"
        class="empty-note"
      >
        <p>Seznama knjižnic ni bilo mogoče naložiti.</p>
        <UButton
          class="mt-3"
          @click="refreshDirectory()"
        >
          Poskusi znova
        </UButton>
      </div>
      <USkeleton
        v-else-if="status === 'pending' && !directory"
        class="mt-4 h-40 rounded-xl"
      />
      <p
        v-else-if="!libraries.length"
        class="empty-note"
      >
        {{ mine ? 'Še nisi član nobene knjižnice.' : 'V Shelfieju še ni knjižnic.' }}
      </p>
      <template v-else>
        <div
          v-for="group in groups"
          :key="group.letter ?? 'all'"
          class="directory-group"
        >
          <h2
            v-if="group.letter"
            class="directory-letter"
          >
            {{ group.letter }}
          </h2>
          <ul class="library-list">
            <li
              v-for="l in group.libraries"
              :key="l.id"
            >
              <UIcon
                name="i-lucide-landmark"
                class="library-icon"
              />
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-baseline gap-2">
                  <component
                    :is="group.letter ? 'h3' : 'h2'"
                    class="library-name"
                  >
                    <NuxtLink :to="{ path: '/', query: { library: l.id } }">{{ l.name }}</NuxtLink>
                  </component>
                  <UBadge
                    v-if="loggedIn && l.myMembership"
                    variant="subtle"
                    color="neutral"
                    size="sm"
                  >
                    {{ roleLabels[l.myMembership.role] }}
                  </UBadge>
                </div>
                <p
                  v-if="l.description"
                  class="mt-1 text-sm text-ink-200"
                >
                  {{ l.description }}
                </p>
                <p class="mt-2 text-sm text-ink-300">
                  {{ counts(l) }}
                </p>
                <template v-if="loggedIn && l.summary">
                  <p
                    v-if="l.summary.myMembership.status === 'blocked'"
                    class="mt-2 text-sm text-ember"
                  >
                    Izposoja je blokirana.
                  </p>
                  <NuxtLink
                    v-if="l.summary.myReadyReservations || l.summary.myOverdueLoans || l.summary.myActiveLoans"
                    :to="{ path: '/loans', query: { library: l.id } }"
                    class="mt-2 inline-block text-sm text-brass-300 underline"
                  >
                    {{ [l.summary.myReadyReservations && `Za prevzem: ${l.summary.myReadyReservations}`, l.summary.myOverdueLoans && `Zamude: ${l.summary.myOverdueLoans}`, l.summary.myActiveLoans && `Izposojeno: ${l.summary.myActiveLoans}`].filter(Boolean).join(' · ') }}
                  </NuxtLink>
                  <NuxtLink
                    v-if="l.summary.pendingRequests"
                    :to="libraryPath(l.id, '/members')"
                    class="mt-2 flex w-fit items-center gap-1.5 text-sm font-semibold text-brass-300 underline"
                  >
                    <UIcon name="i-lucide-user-plus" />Prošnje za članstvo: {{ l.summary.pendingRequests }}
                  </NuxtLink>
                </template>
                <div class="mt-4 flex flex-wrap items-center gap-2">
                  <UButton
                    :to="{ path: '/', query: { library: l.id } }"
                    :variant="loggedIn && l.myMembership ? 'solid' : 'outline'"
                    icon="i-lucide-library-big"
                  >
                    Odpri katalog
                  </UButton>
                  <LibraryMenu
                    v-if="loggedIn && l.myMembership"
                    :library-id="l.id"
                    :name="l.name"
                    :membership="l.myMembership"
                  />
                  <template v-else-if="loggedIn">
                    <template v-if="l.requested">
                      <span class="flex items-center gap-1.5 text-sm text-brass-300"><UIcon name="i-lucide-hourglass" />Prošnja za članstvo čaka</span>
                      <UButton
                        color="neutral"
                        variant="ghost"
                        :loading="busy === `join-${l.id}`"
                        @click="withdrawJoin(l)"
                      >
                        Umakni
                      </UButton>
                    </template>
                    <UButton
                      v-else
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-user-plus"
                      :loading="busy === `join-${l.id}`"
                      @click="join(l)"
                    >
                      Prosi za članstvo
                    </UButton>
                  </template>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.review { margin-bottom:2.5rem; padding:1.25rem 1.5rem; border-radius:var(--panel-radius); border:1px solid var(--color-brass-700); background:color-mix(in oklab,var(--color-brass-950) 45%,transparent); }
.tally { font:600 .875rem var(--font-sans); color:var(--color-brass-300); vertical-align:middle; }
.directory-controls { display:flex; flex-wrap:wrap; align-items:end; justify-content:space-between; gap:1rem; }
.directory-sort { margin-inline-start:auto; }
.directory-group { margin-top:1.75rem; }
.directory-letter { margin-bottom:.45rem; color:var(--color-brass-300); font:600 1rem var(--font-sans); }
.library-list { border-top:3px double #6f593f; }
.library-list li { display:flex; gap:20px; padding:24px 3px; border-bottom:1px solid #554534; }
.library-icon { flex:none; font-size:32px; color:#c7a676; margin-top:3px; }
.library-name { font:400 clamp(22px,2vw,28px)/1.15 var(--font-display); letter-spacing:-.015em; }
.library-name a:hover { color:#fff0c4; }
.empty-note { padding:1.25rem 0 0; color:var(--color-ink-200); }
@media (max-width:500px) { .library-list li { gap:10px; } .library-icon { font-size:22px; } }
</style>
