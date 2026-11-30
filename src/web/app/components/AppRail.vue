<script setup lang="ts">
import { roleLabels } from '#shared/utils/roles'

/** The app's left rail: library switcher, member and curator navigation, account. */
const emit = defineEmits<{ navigate: [] }>()

const { libraryId, library, isCurator, isAdmin, isBlocked } = useLibrary()
const { data: me } = useMe()
const { clear } = useUserSession()
const route = useRoute()

const libraries = computed(() => me.value?.libraries ?? [])
const current = computed(() => libraries.value.find(l => l.id === libraryId.value))

const switcherItems = computed(() => [
  libraries.value.map(l => ({
    label: l.name,
    description: roleLabels[l.myMembership.role],
    icon: l.id === libraryId.value ? 'i-lucide-check' : 'i-lucide-library',
    to: libraryPath(l.id),
    onSelect: () => emit('navigate'),
  })),
  [
    { label: 'Vse moje knjižnice', icon: 'i-lucide-layout-grid', to: '/libraries?all', onSelect: () => emit('navigate') },
    { label: 'Nova knjižnica', icon: 'i-lucide-plus', to: '/libraries/new', onSelect: () => emit('navigate') },
  ],
])

interface NavItem { label: string, icon: string, to: string, badge?: number | null, tone?: 'sun' | 'ember' | 'neutral', soon?: boolean, exact?: boolean }

const memberNav = computed<NavItem[]>(() => {
  if (!libraryId.value) return []
  const l = library.value
  return [
    { label: 'Katalog', icon: 'i-lucide-library-big', to: libraryPath(libraryId.value), exact: true },
    {
      label: 'Moje izposoje',
      icon: 'i-lucide-book-open',
      to: libraryPath(libraryId.value, '/loans'),
      badge: l ? (l.myReadyReservations || l.myOverdueLoans || l.myActiveLoans || null) : null,
      tone: l?.myReadyReservations ? 'sun' : l?.myOverdueLoans ? 'ember' : 'neutral',
    },
  ]
})

const curatorNav = computed<NavItem[]>(() => {
  if (!libraryId.value || !isCurator.value) return []
  return [
    { label: 'Izposoja in vračilo', icon: 'i-lucide-arrow-left-right', to: libraryPath(libraryId.value, '/desk') },
    { label: 'Zamude', icon: 'i-lucide-alarm-clock', to: libraryPath(libraryId.value, '/overdue'), badge: library.value?.overdueLoans || null, tone: 'ember' },
    { label: 'Dodaj knjigo', icon: 'i-lucide-book-plus', to: libraryPath(libraryId.value, '/books/new') },
    { label: 'Člani', icon: 'i-lucide-users', to: libraryPath(libraryId.value, '/members') },
  ]
})

const soonNav = computed<NavItem[]>(() => libraryId.value
  ? [
      { label: 'Skeniraj ISBN', icon: 'i-lucide-scan-barcode', to: libraryPath(libraryId.value, '/scan'), soon: true },
      { label: 'Asistent', icon: 'i-lucide-sparkles', to: libraryPath(libraryId.value, '/assistant'), soon: true },
    ]
  : [])

const settingsNav = computed<NavItem[]>(() => libraryId.value
  ? [{ label: isAdmin.value ? 'Nastavitve knjižnice' : 'O knjižnici', icon: 'i-lucide-settings-2', to: libraryPath(libraryId.value, '/settings') }]
  : [])

function isActive(item: NavItem) {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await clear()
  clearNuxtData()
  await navigateTo('/login')
}

const badgeTone = { sun: 'bg-sun text-ink-950', ember: 'bg-ember text-ink-950', neutral: 'bg-ink-700 text-ink-50' }
</script>

<template>
  <div class="relative flex h-full flex-col gap-6 overflow-y-auto bg-ink-900 px-4 pt-6 pb-4">
    <div
      class="screentone pointer-events-none absolute inset-0 text-ink-700 opacity-60"
      aria-hidden="true"
    />

    <NuxtLink
      to="/libraries"
      class="relative flex items-center gap-3 rounded-lg px-2"
      @click="emit('navigate')"
    >
      <ShelfieMark class="size-9" />
      <span class="font-display text-2xl text-white">Shelfie</span>
    </NuxtLink>

    <UDropdownMenu
      :items="switcherItems"
      :content="{ align: 'start' }"
      :ui="{ content: 'w-64' }"
    >
      <button
        type="button"
        class="relative flex w-full items-center gap-3 rounded-xl border-2 border-ink-700 bg-ink-950/60 px-3 py-2.5 text-left transition-colors hover:border-ink-500 focus-visible:border-sakura-400"
      >
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-bold text-white">{{ current?.name ?? 'Izberi knjižnico' }}</span>
          <span class="block truncate text-xs text-ink-300">
            {{ current ? `${roleLabels[current.myMembership.role]} · ${libraries.length} ${plural(libraries.length, ['knjižnica', 'knjižnici', 'knjižnice', 'knjižnic'])}` : 'Tvoje knjižnice' }}
          </span>
        </span>
        <UIcon
          name="i-lucide-chevrons-up-down"
          class="size-4 shrink-0 text-ink-300"
        />
      </button>
    </UDropdownMenu>

    <UAlert
      v-if="isBlocked"
      color="error"
      variant="subtle"
      icon="i-lucide-ban"
      title="Članstvo je blokirano"
      :description="library?.myMembership.blockedReason ?? 'Katalog in svoje izposoje še vidiš, izposojati in rezervirati pa ne moreš.'"
      class="relative"
    />

    <nav
      class="relative flex flex-col gap-1"
      aria-label="Glavna navigacija"
    >
      <template
        v-for="(group, gi) in [memberNav, curatorNav, settingsNav, soonNav]"
        :key="gi"
      >
        <p
          v-if="gi === 1 && group.length"
          class="mt-4 mb-1 px-3 text-xs font-bold text-ink-400"
        >
          Skrbnik
        </p>
        <p
          v-if="gi === 3 && group.length"
          class="mt-4 mb-1 px-3 text-xs font-bold text-ink-400"
        >
          Kmalu
        </p>
        <NuxtLink
          v-for="item in group"
          :key="item.to"
          :to="item.to"
          class="group flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-medium transition-colors"
          :class="isActive(item) ? 'bg-ink-50 text-ink-950 font-bold' : item.soon ? 'text-ink-400 hover:bg-ink-800 hover:text-ink-200' : 'text-ink-100 hover:bg-ink-800 hover:text-white'"
          :aria-current="isActive(item) ? 'page' : undefined"
          @click="emit('navigate')"
        >
          <UIcon
            :name="item.icon"
            class="size-[18px] shrink-0"
          />
          <span class="flex-1 truncate">{{ item.label }}</span>
          <span
            v-if="item.badge"
            class="tabular rounded-md px-1.5 font-mono text-xs font-medium"
            :class="badgeTone[item.tone ?? 'neutral']"
          >{{ item.badge }}</span>
        </NuxtLink>
      </template>
    </nav>

    <div class="relative mt-auto flex items-center gap-3 rounded-xl border-2 border-ink-800 bg-ink-950/60 p-2.5">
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
