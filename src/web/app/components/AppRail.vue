<script setup lang="ts">
import type { LibrarySummaryDto } from '#shared/types/dto'
import { hasRole, roleLabels } from '#shared/utils/roles'

/**
 * The app's left rail. On top what a member does everywhere (catalogue, my loans);
 * below, each library they belong to, with the curator's tools under the libraries
 * they run. A logged-out visitor sees only the catalogue and the way to log in.
 */
const emit = defineEmits<{ navigate: [] }>()

const { libraryId, library } = useLibrary()
const { data: me } = useMe()
const { clear, loggedIn } = useUserSession()
const route = useRoute()

const libraries = computed(() => me.value?.libraries ?? [])

interface NavItem { label: string, icon: string, to: string, badge?: number | null, tone?: 'sun' | 'ember' | 'neutral', soon?: boolean }

/** One badge for my loans: a copy waiting for me beats an overdue loan beats the count. */
const loansBadge = computed(() => {
  const sum = (k: 'myReadyReservations' | 'myOverdueLoans' | 'myActiveLoans') => libraries.value.reduce((n, l) => n + l[k], 0)
  const ready = sum('myReadyReservations')
  const overdue = sum('myOverdueLoans')
  if (ready) return { badge: ready, tone: 'sun' as const }
  if (overdue) return { badge: overdue, tone: 'ember' as const }
  return { badge: sum('myActiveLoans') || null, tone: 'neutral' as const }
})

const mainNav = computed<NavItem[]>(() => [
  { label: 'Katalog', icon: 'i-lucide-library-big', to: '/catalog' },
  ...(loggedIn.value
    ? [
        { label: 'Moje izposoje', icon: 'i-lucide-book-open', to: '/loans', ...loansBadge.value },
        { label: 'AI iskanje', icon: 'i-lucide-sparkles', to: '/search', soon: true },
      ]
    : []),
])

const runs = (l: LibrarySummaryDto) => l.myMembership.status === 'active' && hasRole(l.myMembership.role, 'curator')

function curatorNav(l: LibrarySummaryDto): NavItem[] {
  const base = libraryPath(l.id)
  const overdue = l.id === libraryId.value ? library.value?.overdueLoans : null
  return [
    { label: 'Izposoja in vračilo', icon: 'i-lucide-arrow-left-right', to: `${base}/desk` },
    { label: 'Zamude', icon: 'i-lucide-alarm-clock', to: `${base}/overdue`, badge: overdue || null, tone: 'ember' },
    { label: 'Dodaj knjigo', icon: 'i-lucide-book-plus', to: `${base}/books/new` },
    { label: 'Člani', icon: 'i-lucide-users', to: `${base}/members` },
  ]
}

const isActive = (to: string) => route.path === to || route.path.startsWith(`${to}/`)

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  clearNuxtData()
  await navigateTo('/login')
}

const badgeTone = { sun: 'bg-sun text-ink-950', ember: 'bg-ember text-ink-950', neutral: 'bg-ink-700 text-ink-50' }
</script>

<template>
  <div class="flex h-full flex-col gap-6 overflow-y-auto bg-ink-900 px-4 pt-6 pb-4">
    <NuxtLink
      to="/catalog"
      class="flex items-center gap-3 rounded-lg px-2"
      @click="emit('navigate')"
    >
      <ShelfieMark class="size-9" />
      <span class="font-display text-2xl text-white">Shelfie</span>
    </NuxtLink>

    <nav
      class="flex flex-col gap-1"
      aria-label="Glavna navigacija"
    >
      <NuxtLink
        v-for="item in mainNav"
        :key="item.to"
        :to="item.to"
        class="nav-item"
        :class="{ on: isActive(item.to), soon: item.soon }"
        :aria-current="isActive(item.to) ? 'page' : undefined"
        @click="emit('navigate')"
      >
        <UIcon
          :name="item.icon"
          class="size-[18px] shrink-0"
        />
        <span class="flex-1 truncate">{{ item.label }}</span>
        <span
          v-if="item.soon"
          class="rounded-md border border-ink-700 px-1.5 text-[11px] font-bold text-ink-300"
        >kmalu</span>
        <span
          v-else-if="item.badge"
          class="tabular rounded-md px-1.5 font-mono text-xs font-medium"
          :class="badgeTone[item.tone ?? 'neutral']"
        >{{ item.badge }}</span>
      </NuxtLink>
    </nav>

    <nav
      v-if="loggedIn"
      class="flex flex-col gap-1"
      aria-label="Moje knjižnice"
    >
      <NuxtLink
        to="/libraries"
        class="mb-1 px-3 text-xs font-bold text-ink-400 hover:text-ink-200"
        @click="emit('navigate')"
      >
        Knjižnice
      </NuxtLink>
      <div
        v-for="l in libraries"
        :key="l.id"
        class="flex flex-col gap-0.5"
      >
        <NuxtLink
          :to="libraryPath(l.id, '/settings')"
          class="nav-item"
          :class="{ on: isActive(libraryPath(l.id, '/settings')) }"
          :aria-current="isActive(libraryPath(l.id, '/settings')) ? 'page' : undefined"
          @click="emit('navigate')"
        >
          <UIcon
            name="i-lucide-library"
            class="size-[18px] shrink-0"
          />
          <span class="min-w-0 flex-1">
            <span class="block truncate">{{ l.name }}</span>
            <span
              class="role block truncate text-xs font-medium"
              :class="{ blocked: l.myMembership.status === 'blocked' }"
            >{{ l.myMembership.status === 'blocked' ? 'blokirano' : roleLabels[l.myMembership.role] }}</span>
          </span>
        </NuxtLink>
        <template v-if="runs(l)">
          <NuxtLink
            v-for="item in curatorNav(l)"
            :key="item.to"
            :to="item.to"
            class="nav-item sub"
            :class="{ on: isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            @click="emit('navigate')"
          >
            <UIcon
              :name="item.icon"
              class="size-4 shrink-0"
            />
            <span class="flex-1 truncate">{{ item.label }}</span>
            <span
              v-if="item.badge"
              class="tabular rounded-md px-1.5 font-mono text-xs font-medium"
              :class="badgeTone[item.tone ?? 'neutral']"
            >{{ item.badge }}</span>
          </NuxtLink>
        </template>
      </div>
      <NuxtLink
        to="/libraries/new"
        class="nav-item soon"
        :class="{ on: isActive('/libraries/new') }"
        @click="emit('navigate')"
      >
        <UIcon
          name="i-lucide-plus"
          class="size-[18px] shrink-0"
        />
        <span class="flex-1 truncate">Nova knjižnica</span>
      </NuxtLink>
    </nav>

    <div
      v-if="!loggedIn"
      class="mt-auto flex flex-col gap-2 rounded-xl border-2 border-ink-800 bg-ink-950 p-3"
    >
      <p class="text-sm text-ink-200">
        Za izposojo in rezervacijo se prijavi.
      </p>
      <UButton
        :to="{ path: '/login', query: { redirect: route.fullPath } }"
        block
        @click="emit('navigate')"
      >
        Prijava
      </UButton>
      <UButton
        to="/register"
        color="neutral"
        variant="soft"
        block
        @click="emit('navigate')"
      >
        Nov račun
      </UButton>
    </div>

    <div
      v-else
      class="mt-auto flex items-center gap-3 rounded-xl border-2 border-ink-800 bg-ink-950 p-2.5"
    >
      <UAvatar
        :alt="me?.user.name"
        size="sm"
        class="bg-sakura-500 font-bold text-ink-950"
      />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-bold text-white">
          {{ me?.user.name }}
        </p>
        <p class="truncate text-xs text-ink-300">
          {{ me?.user.email }}
        </p>
      </div>
      <UTooltip text="Odjava">
        <UButton
          icon="i-lucide-log-out"
          color="neutral"
          variant="ghost"
          size="sm"
          aria-label="Odjava"
          @click="logout"
        />
      </UTooltip>
    </div>
  </div>
</template>

<style scoped>
.nav-item {
  display: flex; align-items: center; gap: 0.75rem;
  border-radius: 0.5rem; padding: 0.5rem 0.75rem;
  font-size: 15px; font-weight: 500; color: var(--color-ink-100);
  transition: background-color 150ms ease, color 150ms ease;
}
.nav-item:hover { background: var(--color-ink-800); color: #fff; }
.nav-item.sub { margin-left: 1.15rem; padding-block: 0.375rem; font-size: 14px; color: var(--color-ink-200); }
.nav-item.soon { color: var(--color-ink-300); }
.nav-item.on { background: var(--color-ink-50); color: var(--color-ink-950); font-weight: 700; }
.role { color: var(--color-ink-400); }
.role.blocked { color: var(--color-ember); }
.nav-item.on .role { color: var(--color-ink-600); }
</style>
