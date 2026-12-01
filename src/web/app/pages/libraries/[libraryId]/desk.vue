<script setup lang="ts">
import type { CheckInResultDto, LoanDto, MemberDto, ReservationDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Izposoja in vračilo · Shelfie' })

const route = useRoute()
const { $api } = useNuxtApp()
const toast = useToast()
const { libraryId, library, isCurator, refresh: refreshLibrary } = useLibrary()
const base = computed(() => `/api/libraries/${libraryId.value}`)

const { data: members } = useApi<MemberDto[]>(() => `${base.value}/members`, { immediate: isCurator.value, watch: [isCurator] })
const { data: loans, refresh: refreshLoans } = useApi<Page<LoanDto>>(() => `${base.value}/loans`, { query: { scope: 'all', filter: 'active', pageSize: 100 }, immediate: isCurator.value, watch: [isCurator] })
const { data: holds, refresh: refreshHolds } = useApi<Page<ReservationDto>>(() => `${base.value}/reservations`, { query: { scope: 'all', filter: 'open', pageSize: 100 }, immediate: isCurator.value, watch: [isCurator] })
const readyHolds = computed(() => holds.value?.items.filter(r => r.status === 'ready') ?? [])
const operation = ref<'out' | 'in'>('out')

const memberItems = computed(() => (members.value ?? []).map(m => ({
  label: m.name,
  value: m.userId,
  description: m.status === 'blocked' ? 'blokiran' : m.overdueLoans ? `${m.overdueLoans} v zamudi` : `${m.activeLoans}/${library.value?.maxLoans ?? '?'} izposoj`,
  disabled: m.status === 'blocked',
})))
const borrower = ref<number | undefined>()
const outLabel = ref(typeof route.query.copy === 'string' ? route.query.copy : '')
const outBusy = ref(false)
const lastOut = ref<LoanDto | null>(null)
const outError = ref('')
const selected = computed(() => members.value?.find(m => m.userId === borrower.value))

// A held copy can only go to the member it is held for: pick them automatically.
watch([outLabel, readyHolds], ([label, holds]) => {
  const hold = holds.find(h => h.copyLabel?.toUpperCase() === label.trim().toUpperCase())
  if (hold) borrower.value = hold.user.id
}, { immediate: true })

async function checkOut() {
  outError.value = ''
  outBusy.value = true
  try {
    lastOut.value = await $api<LoanDto>(`${base.value}/loans`, { method: 'POST', body: { userId: borrower.value, copyLabel: outLabel.value } })
    toast.add({ title: `${lastOut.value.copyLabel} izposojen: ${lastOut.value.user.name}`, description: `Rok vračila ${formatLong(lastOut.value.dueAt)}`, color: 'success', icon: 'i-lucide-check' })
    outLabel.value = ''
    await Promise.all([refreshLoans(), refreshHolds(), refreshLibrary()])
  }
  catch (e) {
    outError.value = problemMessage(e)
  }
  finally {
    outBusy.value = false
  }
}

const inLabel = ref('')
const inBusy = ref(false)
const lastIn = ref<CheckInResultDto | null>(null)
const inError = ref('')

async function checkIn(body: { copyLabel?: string, loanId?: number }) {
  inError.value = ''
  inBusy.value = true
  try {
    lastIn.value = await $api<CheckInResultDto>(`${base.value}/loans/checkin`, { method: 'POST', body })
    inLabel.value = ''
    await Promise.all([refreshLoans(), refreshHolds(), refreshLibrary()])
  }
  catch (e) {
    inError.value = problemMessage(e)
  }
  finally {
    inBusy.value = false
  }
}

const loanFilter = ref('')
const filteredLoans = computed(() => {
  const f = loanFilter.value.trim().toLowerCase()
  const list = loans.value?.items ?? []
  return f ? list.filter(l => `${l.book.title} ${l.user.name} ${l.copyLabel}`.toLowerCase().includes(f)) : list
})
</script>

<template>
  <div class="page">
    <PageHead
      title="Izposoja in vračilo"
      lead="Vpiši oznako z nalepke na izvodu. Vrnjen izvod gre samodejno prvemu v čakalni vrsti, sicer nazaj na polico."
    />

    <UAlert
      v-if="!isCurator"
      color="neutral"
      variant="subtle"
      title="Izposojo in vračilo vodijo skrbniki knjižnice."
    />

    <template v-else>
      <UFieldGroup
        class="mb-4 sm:hidden"
        aria-label="Opravilo na izposojevalnem pultu"
      >
        <UButton
          :variant="operation === 'out' ? 'solid' : 'outline'"
          :aria-pressed="operation === 'out'"
          @click="operation = 'out'"
        >
          Izposoja
        </UButton>
        <UButton
          :variant="operation === 'in' ? 'solid' : 'outline'"
          :aria-pressed="operation === 'in'"
          @click="operation = 'in'"
        >
          Vračilo
        </UButton>
      </UFieldGroup>
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <form
          class="desk-panel"
          :class="{ 'max-sm:hidden': operation !== 'out' }"
          @submit.prevent="checkOut"
        >
          <h2 class="font-display flex items-center gap-3 text-2xl text-ink-50">
            <span class="grid size-10 place-items-center rounded-xl bg-brass-500 text-ink-950"><UIcon
              name="i-lucide-arrow-up-right"
              class="size-5"
            /></span>
            Izposodi
          </h2>
          <div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <UFormField label="Član">
              <USelectMenu
                v-model="borrower"
                :items="memberItems"
                value-key="value"
                placeholder="Izberi člana"
                size="xl"
                class="w-full"
                :search-input="{ placeholder: 'Išči po imenu' }"
              />
            </UFormField>
            <UFormField label="Oznaka izvoda">
              <UInput
                v-model="outLabel"
                size="xl"
                placeholder="D-001"
                class="w-full"
                :ui="{ base: 'font-mono uppercase placeholder:normal-case placeholder:font-sans' }"
              />
            </UFormField>
          </div>
          <p
            v-if="selected"
            class="mt-3 text-sm"
            :class="selected.overdueLoans ? 'text-ember' : 'text-ink-300'"
          >
            {{ selected.name }}: {{ selected.activeLoans }} od {{ library?.maxLoans }} izposoj<span v-if="selected.overdueLoans">, {{ selected.overdueLoans }} v zamudi (izposoja ni mogoča)</span>.
          </p>
          <UAlert
            v-if="outError"
            class="mt-4"
            color="error"
            variant="subtle"
            icon="i-lucide-circle-alert"
            :title="outError"
          />
          <div
            v-if="lastOut"
            class="mt-4 rounded-xl border border-mint/60 bg-mint/10 px-4 py-3 text-sm text-ink-100"
          >
            <strong class="text-mint">Izposojeno.</strong> {{ lastOut.book.title }} ({{ lastOut.copyLabel }}) za {{ lastOut.user.name }}, rok {{ formatLong(lastOut.dueAt) }}.
          </div>
          <UButton
            type="submit"
            size="xl"
            class="mt-6"
            :loading="outBusy"
            :disabled="!borrower || !outLabel.trim()"
          >
            Izposodi izvod
          </UButton>
        </form>

        <form
          class="desk-panel"
          :class="{ 'max-sm:hidden': operation !== 'in' }"
          @submit.prevent="checkIn({ copyLabel: inLabel })"
        >
          <h2 class="font-display flex items-center gap-3 text-2xl text-ink-50">
            <span class="grid size-10 place-items-center rounded-xl bg-mint text-ink-950"><UIcon
              name="i-lucide-arrow-down-left"
              class="size-5"
            /></span>
            Vrni
          </h2>
          <div class="mt-6">
            <UFormField label="Oznaka izvoda">
              <UInput
                v-model="inLabel"
                size="xl"
                placeholder="D-010"
                class="w-full sm:w-56"
                :ui="{ base: 'font-mono uppercase placeholder:normal-case placeholder:font-sans' }"
              />
            </UFormField>
          </div>
          <UAlert
            v-if="inError"
            class="mt-4"
            color="error"
            variant="subtle"
            icon="i-lucide-circle-alert"
            :title="inError"
          />
          <div
            v-if="lastIn"
            class="mt-4 rounded-xl border px-4 py-3 text-sm text-ink-100"
            :class="lastIn.heldFor ? 'border-sun bg-sun/10' : 'border-mint/60 bg-mint/10'"
          >
            <strong :class="lastIn.heldFor ? 'text-sun' : 'text-mint'">Vrnjeno.</strong>
            {{ lastIn.loan.book.title }} ({{ lastIn.loan.copyLabel }}) od {{ lastIn.loan.user.name }}<span v-if="lastIn.loan.daysOverdue">, {{ lastIn.loan.daysOverdue }} dni zamude</span>.
            <template v-if="lastIn.heldFor">
              <br>Odloži ga na polico za prevzem: čaka <strong>{{ lastIn.heldFor.userName }}</strong> do {{ formatLong(lastIn.heldFor.readyUntil) }}.
            </template>
            <template v-else>
              <br>Postavi ga nazaj na polico.
            </template>
          </div>
          <UButton
            type="submit"
            size="xl"
            class="mt-6"
            color="neutral"
            :loading="inBusy"
            :disabled="!inLabel.trim()"
          >
            Sprejmi vračilo
          </UButton>
        </form>
      </div>

      <section
        v-if="readyHolds.length"
        class="mt-10"
      >
        <h2 class="font-display text-2xl text-ink-50">
          Na polici za prevzem
        </h2>
        <ul class="mt-4 flex flex-wrap gap-3">
          <li
            v-for="h in readyHolds"
            :key="h.id"
            class="flex items-center gap-4 rounded-xl border border-sun/70 bg-sun/10 px-4 py-3"
          >
            <span class="tabular font-mono text-lg font-medium text-sun">{{ h.copyLabel }}</span>
            <span class="text-sm">
              <span class="block font-bold text-ink-50">{{ h.book.title }}</span>
              <span class="block text-ink-300">za {{ h.user.name }} · do {{ formatShort(h.readyUntil!) }}</span>
            </span>
            <UButton
              size="xs"
              color="neutral"
              variant="soft"
              @click="outLabel = h.copyLabel ?? ''; borrower = h.user.id"
            >
              Izposodi
            </UButton>
          </li>
        </ul>
      </section>

      <section class="mt-10">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <h2 class="font-display text-2xl text-ink-50">
            Trenutno izposojeno <span class="font-sans text-base font-medium text-ink-400 tabular">{{ loans?.total ?? 0 }}</span>
          </h2>
          <UInput
            v-model="loanFilter"
            icon="i-lucide-search"
            placeholder="Filtriraj po knjigi, članu, oznaki"
            class="w-full sm:w-80"
          />
        </div>
        <div class="relative mt-4 overflow-x-auto rounded-xl border border-ink-800">
          <table class="w-full min-w-[640px] text-left text-sm">
            <thead class="bg-ink-900 text-ink-300">
              <tr>
                <th class="px-4 py-3 font-bold">
                  Izvod
                </th>
                <th class="px-4 py-3 font-bold">
                  Knjiga
                </th>
                <th class="px-4 py-3 font-bold">
                  Član
                </th>
                <th class="px-4 py-3 font-bold">
                  Rok
                </th>
                <th class="px-4 py-3">
                  <span class="sr-only">Dejanja</span>
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-ink-800">
              <tr
                v-for="l in filteredLoans"
                :key="l.id"
                :class="l.overdue ? 'bg-ember/5' : ''"
              >
                <td class="tabular px-4 py-3 font-mono font-medium text-ink-50">
                  {{ l.copyLabel }}
                </td>
                <td class="px-4 py-3">
                  <NuxtLink
                    :to="libraryPath(libraryId, `/books/${l.book.id}`)"
                    class="font-bold text-ink-50 hover:text-brass-300"
                  >{{ l.book.title }}</NuxtLink>
                </td>
                <td class="px-4 py-3 text-ink-100">
                  {{ l.user.name }}
                </td>
                <td
                  class="tabular px-4 py-3"
                  :class="l.overdue ? 'font-bold text-ember' : 'text-ink-100'"
                >
                  {{ formatShort(l.dueAt) }}<span v-if="l.overdue"> · {{ l.daysOverdue }} d zamude</span>
                </td>
                <td class="px-4 py-3 text-right">
                  <UButton
                    size="xs"
                    color="neutral"
                    variant="soft"
                    icon="i-lucide-undo-2"
                    :loading="inBusy"
                    @click="checkIn({ loanId: l.id })"
                  >
                    Vrni
                  </UButton>
                </td>
              </tr>
              <tr v-if="!filteredLoans.length">
                <td
                  colspan="5"
                  class="px-4 py-6 text-ink-300"
                >
                  {{ loanFilter ? 'Nič ne ustreza filtru.' : 'Trenutno ni nobena knjiga izposojena.' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.desk-panel {
  border: 1px solid var(--color-ink-800);
  border-radius: 1.25rem;
  padding: 1.5rem;
  background: color-mix(in oklab, var(--color-ink-900) 70%, transparent);
}
</style>
