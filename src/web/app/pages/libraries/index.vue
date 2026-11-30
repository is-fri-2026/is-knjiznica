<script setup lang="ts">
import { roleLabels } from '#shared/utils/roles'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Moje knjižnice · Shelfie' })

const route = useRoute()
const { data: me, status } = useMe()
const libraries = computed(() => me.value?.libraries ?? [])

// One library: go straight to its wall (unless the user opened the list on purpose).
watch(libraries, (list) => {
  if (list.length === 1 && route.query.all === undefined) navigateTo(libraryPath(list[0]!.id), { replace: true })
}, { immediate: true })

const hues = ['#ff6a9f', '#6cc7ff', '#9b7cff', '#ffc53d', '#3ee0a8', '#ff7a59']
</script>

<template>
  <div class="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <h1 class="font-display text-4xl text-white sm:text-5xl">
      Tvoje knjižnice
    </h1>
    <p class="mt-3 max-w-2xl text-ink-300">
      Član si lahko več knjižnic hkrati, na primer doma in kluba. Vloga velja za vsako posebej.
    </p>

    <div
      v-if="status === 'pending' && !me"
      class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
    >
      <USkeleton
        v-for="i in 3"
        :key="i"
        class="h-56 rounded-2xl"
      />
    </div>

    <div
      v-else
      class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
    >
      <NuxtLink
        v-for="(l, i) in libraries"
        :key="l.id"
        :to="libraryPath(l.id)"
        class="door group relative flex min-h-60 flex-col overflow-hidden rounded-2xl border-2 border-ink-800 bg-ink-900 p-6 transition-[border-color,translate] duration-300 hover:-translate-y-1 hover:border-ink-600"
        :style="{ '--hue': hues[l.id % hues.length] }"
      >
        <!-- A shelf of spines in the library's colour -->
        <div
          class="absolute inset-x-0 top-0 flex h-24 items-end gap-1 overflow-hidden border-b-2 border-ink-950 bg-ink-950 px-5"
          aria-hidden="true"
        >
          <span
            v-for="k in 18"
            :key="k"
            class="shrink-0 rounded-t-[2px] border-2 border-b-0 border-ink-950"
            :style="{ width: `${10 + ((k * 7 + l.id) % 9)}px`, height: `${48 + ((k * 13 + i * 5) % 34)}px`, background: k % 4 === 0 ? 'var(--hue)' : ['#3a3170', '#2e2758', '#544a8f'][k % 3] }"
          />
        </div>
        <div class="relative mt-24 flex flex-1 flex-col">
          <div class="flex items-start justify-between gap-3">
            <h2 class="font-display text-2xl leading-tight text-white">
              {{ l.name }}
            </h2>
            <UBadge
              :label="roleLabels[l.myMembership.role]"
              color="neutral"
              variant="outline"
              class="shrink-0 capitalize"
            />
          </div>
          <p
            v-if="l.description"
            class="mt-2 line-clamp-2 text-sm text-ink-300"
          >
            {{ l.description }}
          </p>
          <div class="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-5 text-sm text-ink-200">
            <span>{{ l.bookCount }} {{ plural(l.bookCount, ['naslov', 'naslova', 'naslovi', 'naslovov']) }}</span>
            <span>{{ l.memberCount }} {{ plural(l.memberCount, ['član', 'člana', 'člani', 'članov']) }}</span>
            <span
              v-if="l.myReadyReservations"
              class="font-bold text-sun"
            >{{ l.myReadyReservations }} te čaka</span>
            <span
              v-if="l.myOverdueLoans"
              class="font-bold text-ember"
            >{{ l.myOverdueLoans }} v zamudi</span>
            <span v-else-if="l.myActiveLoans">{{ l.myActiveLoans }} pri tebi</span>
            <span
              v-if="l.myMembership.status === 'blocked'"
              class="font-bold text-ember"
            >blokirano</span>
          </div>
        </div>
      </NuxtLink>

      <NuxtLink
        to="/libraries/new"
        class="flex min-h-60 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink-700 p-6 text-center transition-colors hover:border-sakura-400 hover:bg-ink-900"
      >
        <span class="grid size-12 place-items-center rounded-full bg-sakura-500 text-ink-950"><UIcon
          name="i-lucide-plus"
          class="size-6"
        /></span>
        <span class="font-display text-xl text-white">Ustanovi knjižnico</span>
        <span class="max-w-60 text-sm text-ink-300">Postaneš njen administrator in nastaviš pravila izposoje.</span>
      </NuxtLink>
    </div>

    <div
      v-if="me && !libraries.length"
      class="mt-10 max-w-2xl rounded-2xl border-2 border-ink-800 bg-ink-900 p-6"
    >
      <p class="font-display text-xl text-white">
        Še nisi član nobene knjižnice.
      </p>
      <p class="mt-2 text-ink-300">
        Skrbnika svoje knjižnice prosi, naj te doda z e-naslovom <strong class="font-mono text-ink-100">{{ me.user.email }}</strong>, ali pa ustanovi svojo.
      </p>
    </div>
  </div>
</template>
