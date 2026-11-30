<script setup lang="ts">
import type { LoanDto, MemberDto } from '#shared/types/dto'
import type { Page } from '#shared/types/api'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Zamude · Shelfie' })

const { $api } = useNuxtApp()
const toast = useToast()
const { libraryId, isCurator, isAdmin, refresh: refreshLibrary } = useLibrary()
const base = computed(() => `/api/libraries/${libraryId.value}`)
const { data, refresh, status } = useApi<Page<LoanDto>>(() => `${base.value}/loans`, { query: { scope: 'all', filter: 'overdue', pageSize: 100 }, immediate: isCurator.value, watch: [isCurator] })
const { data: members, refresh: refreshMembers } = useApi<MemberDto[]>(() => `${base.value}/members`, { immediate: isCurator.value, watch: [isCurator] })
const memberById = computed(() => new Map((members.value ?? []).map(m => [m.userId, m])))

// Group by member: a curator chases people, not loans.
const groups = computed(() => {
  const map = new Map<number, { user: LoanDto['user'], loans: LoanDto[], worst: number }>()
  for (const l of data.value?.items ?? []) {
    const g = map.get(l.user.id) ?? { user: l.user, loans: [], worst: 0 }
    g.loans.push(l)
    g.worst = Math.max(g.worst, l.daysOverdue)
    map.set(l.user.id, g)
  }
  return [...map.values()].sort((a, b) => b.worst - a.worst)
})

const busy = ref<string | null>(null)
async function act(key: string, fn: () => Promise<unknown>, msg: string) {
  busy.value = key
  try {
    await fn()
    toast.add({ title: msg, color: 'success', icon: 'i-lucide-check' })
    await Promise.all([refresh(), refreshMembers(), refreshLibrary()])
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    busy.value = null
  }
}
const checkIn = (l: LoanDto) => act(`in-${l.id}`, () => $api(`${base.value}/loans/checkin`, { method: 'POST', body: { loanId: l.id } }), `${l.copyLabel} je vrnjen`)
const block = (userId: number, name: string, days: number) => act(`block-${userId}`, () => $api(`${base.value}/members/${userId}`, { method: 'PATCH', body: { status: 'blocked', blockedReason: `Zamuda pri vračilu (${days} dni).` } }), `${name} je blokiran`)
const unblock = (userId: number, name: string) => act(`block-${userId}`, () => $api(`${base.value}/members/${userId}`, { method: 'PATCH', body: { status: 'active' } }), `${name} je odblokiran`)

function mailto(g: { user: LoanDto['user'], loans: LoanDto[] }) {
  const list = g.loans.map(l => `- ${l.book.title} (${l.copyLabel}), rok ${formatLong(l.dueAt)}`).join('\n')
  const body = `Živjo ${g.user.name.split(' ')[0]},\n\nv knjižnici te pogrešajo te knjige:\n${list}\n\nProsim, vrni jih čim prej. Hvala!`
  return `mailto:${g.user.email}?subject=${encodeURIComponent('Vrnitev knjige')}&body=${encodeURIComponent(body)}`
}
</script>

<template>
  <div class="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <h1 class="font-display text-4xl text-white sm:text-5xl">
      Zamude
    </h1>
    <p class="mt-3 max-w-2xl text-ink-300">
      Člani z zamudo si ne morejo izposoditi novih knjig, dokler ne vrnejo. Ponavljajoče zamudnike lahko blokiraš.
    </p>

    <UAlert
      v-if="!isCurator"
      class="mt-6"
      color="neutral"
      variant="subtle"
      title="Zamude vidijo skrbniki knjižnice."
    />

    <template v-else>
      <div
        v-if="status === 'pending' && !data"
        class="mt-8 space-y-3"
      >
        <USkeleton
          v-for="i in 2"
          :key="i"
          class="h-32 rounded-2xl"
        />
      </div>

      <div
        v-else-if="!groups.length"
        class="mt-10 flex max-w-xl items-center gap-5 rounded-2xl border-2 border-mint/50 bg-mint/10 p-6"
      >
        <UIcon
          name="i-lucide-party-popper"
          class="size-10 shrink-0 text-mint"
        />
        <div>
          <p class="font-display text-xl text-white">
            Nihče ne zamuja.
          </p>
          <p class="mt-1 text-ink-200">
            Vse izposojene knjige so še v roku.
          </p>
        </div>
      </div>

      <ul
        v-else
        class="mt-8 space-y-5"
      >
        <li
          v-for="g in groups"
          :key="g.user.id"
          class="overflow-hidden rounded-2xl border-2 border-ember/50 bg-ink-900/70"
        >
          <div class="flex flex-wrap items-center gap-4 border-b-2 border-ink-800 px-5 py-4">
            <span
              class="numeral-outline text-6xl text-ember"
              :aria-label="`${g.worst} dni zamude`"
            >{{ g.worst }}</span>
            <div class="min-w-0 flex-1">
              <p class="font-display text-xl text-white">
                {{ g.user.name }}
              </p>
              <p class="text-sm text-ink-300">
                {{ g.user.email }} · najdaljša zamuda {{ g.worst }} {{ plural(g.worst, ['dan', 'dneva', 'dni', 'dni']) }}
                <UBadge
                  v-if="memberById.get(g.user.id)?.status === 'blocked'"
                  color="error"
                  variant="subtle"
                  class="ml-2"
                  label="blokiran"
                />
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <UButton
                :href="mailto(g)"
                color="neutral"
                variant="soft"
                icon="i-lucide-mail"
                external
              >
                Opomni po e-pošti
              </UButton>
              <template v-if="memberById.get(g.user.id)?.role === 'member' || isAdmin">
                <UButton
                  v-if="memberById.get(g.user.id)?.status === 'blocked'"
                  color="neutral"
                  variant="ghost"
                  icon="i-lucide-unlock"
                  :loading="busy === `block-${g.user.id}`"
                  @click="unblock(g.user.id, g.user.name)"
                >
                  Odblokiraj
                </UButton>
                <UButton
                  v-else
                  color="error"
                  variant="soft"
                  icon="i-lucide-ban"
                  :loading="busy === `block-${g.user.id}`"
                  @click="block(g.user.id, g.user.name, g.worst)"
                >
                  Blokiraj
                </UButton>
              </template>
            </div>
          </div>
          <ul class="divide-y-2 divide-ink-800">
            <li
              v-for="l in g.loans"
              :key="l.id"
              class="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
            >
              <span class="tabular w-16 font-mono font-medium text-white">{{ l.copyLabel }}</span>
              <NuxtLink
                :to="libraryPath(libraryId, `/books/${l.book.id}`)"
                class="min-w-0 flex-1 font-bold text-white hover:text-sakura-300"
              >{{ l.book.title }}</NuxtLink>
              <span class="tabular text-sm text-ember">rok {{ formatShort(l.dueAt) }} · {{ l.daysOverdue }} d</span>
              <UButton
                size="xs"
                color="neutral"
                variant="soft"
                icon="i-lucide-undo-2"
                :loading="busy === `in-${l.id}`"
                @click="checkIn(l)"
              >
                Vrnjeno
              </UButton>
            </li>
          </ul>
        </li>
      </ul>
    </template>
  </div>
</template>
