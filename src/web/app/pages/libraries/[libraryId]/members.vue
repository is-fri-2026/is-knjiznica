<script setup lang="ts">
import type { MemberDto } from '#shared/types/dto'
import { type LibraryRole, roleLabels } from '#shared/utils/roles'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Člani · Shelfie' })

const { $api } = useNuxtApp()
const toast = useToast()
const { data: me } = useMe()
const { libraryId, isCurator, isAdmin, refresh: refreshLibrary } = useLibrary()
const base = computed(() => `/api/libraries/${libraryId.value}`)
const { data: members, refresh, status } = useApi<MemberDto[]>(() => `${base.value}/members`, { immediate: isCurator.value, watch: [isCurator] })

const filter = ref('')
const shown = computed(() => {
  const f = filter.value.trim().toLowerCase()
  return (members.value ?? []).filter(m => !f || `${m.name} ${m.email}`.toLowerCase().includes(f))
})

const busy = ref<string | null>(null)
async function act(key: string, fn: () => Promise<unknown>, msg: string) {
  busy.value = key
  try {
    await fn()
    toast.add({ title: msg, color: 'success', icon: 'i-lucide-check' })
    await Promise.all([refresh(), refreshLibrary()])
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    busy.value = null
  }
}

// --- add (admin)
const newEmail = ref('')
const newRole = ref<LibraryRole>('member')
async function add() {
  await act('add', () => $api(`${base.value}/members`, { method: 'POST', body: { email: newEmail.value, role: newRole.value } }), `${newEmail.value} je dodan v knjižnico`)
  newEmail.value = ''
}

const roleItems = (['member', 'curator', 'admin'] as const).map(r => ({ label: roleLabels[r], value: r }))
const setRole = (m: MemberDto, role: LibraryRole) => act(`role-${m.userId}`, () => $api(`${base.value}/members/${m.userId}`, { method: 'PATCH', body: { role } }), `${m.name} je zdaj ${roleLabels[role]}`)

// --- block with a reason
const blocking = ref<MemberDto | null>(null)
const reason = ref('')
async function confirmBlock() {
  const m = blocking.value!
  await act(`block-${m.userId}`, () => $api(`${base.value}/members/${m.userId}`, { method: 'PATCH', body: { status: 'blocked', blockedReason: reason.value || null } }), `${m.name} je blokiran`)
  blocking.value = null
  reason.value = ''
}
const unblock = (m: MemberDto) => act(`block-${m.userId}`, () => $api(`${base.value}/members/${m.userId}`, { method: 'PATCH', body: { status: 'active' } }), `${m.name} je odblokiran`)

const removing = ref<MemberDto | null>(null)
async function confirmRemove() {
  const m = removing.value!
  await act(`remove-${m.userId}`, () => $api(`${base.value}/members/${m.userId}`, { method: 'DELETE' }), `${m.name} ni več član`)
  removing.value = null
}

const canBlock = (m: MemberDto) => m.userId !== me.value?.user.id && (m.role === 'member' || isAdmin.value)
</script>

<template>
  <div class="px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <h1 class="font-display text-4xl text-white sm:text-5xl">
      Člani
    </h1>
    <p class="mt-3 max-w-2xl text-ink-300">
      Člani si izposojajo in rezervirajo, skrbniki vodijo izposojo in zbirko, administratorji še člane in pravila.
    </p>

    <UAlert
      v-if="!isCurator"
      class="mt-6"
      color="neutral"
      variant="subtle"
      title="Seznam članov vidijo skrbniki knjižnice."
    />

    <template v-else>
      <form
        v-if="isAdmin"
        class="mt-8 flex max-w-3xl flex-wrap items-end gap-3 rounded-2xl border-2 border-ink-800 bg-ink-900/60 p-5"
        @submit.prevent="add"
      >
        <UFormField
          label="Dodaj člana z e-naslovom"
          help="Oseba mora že imeti račun v Shelfie."
          class="min-w-64 flex-1"
        >
          <UInput
            v-model="newEmail"
            type="email"
            placeholder="ime@dom.si"
            size="lg"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Vloga">
          <USelect
            v-model="newRole"
            :items="roleItems"
            size="lg"
            class="w-40"
          />
        </UFormField>
        <UButton
          type="submit"
          size="lg"
          icon="i-lucide-user-plus"
          :loading="busy === 'add'"
          :disabled="!newEmail.includes('@')"
        >
          Dodaj
        </UButton>
      </form>

      <div class="mt-8 flex flex-wrap items-end justify-between gap-3">
        <p class="text-ink-300">
          {{ members?.length ?? 0 }} {{ plural(members?.length ?? 0, ['član', 'člana', 'člani', 'članov']) }}
        </p>
        <UInput
          v-model="filter"
          icon="i-lucide-search"
          placeholder="Išči po imenu ali e-naslovu"
          class="w-full sm:w-80"
        />
      </div>

      <div
        v-if="status === 'pending' && !members"
        class="mt-4 space-y-2"
      >
        <USkeleton
          v-for="i in 4"
          :key="i"
          class="h-14 rounded-lg"
        />
      </div>
      <div
        v-else
        class="relative mt-4 overflow-x-auto rounded-xl border-2 border-ink-800"
      >
        <table class="w-full min-w-[760px] text-left text-sm">
          <thead class="bg-ink-900 text-ink-300">
            <tr>
              <th class="px-4 py-3 font-bold">
                Član
              </th>
              <th class="px-4 py-3 font-bold">
                Vloga
              </th>
              <th class="px-4 py-3 font-bold">
                Izposoje
              </th>
              <th class="px-4 py-3 font-bold">
                Stanje
              </th>
              <th class="px-4 py-3">
                <span class="sr-only">Dejanja</span>
              </th>
            </tr>
          </thead>
          <tbody class="divide-y-2 divide-ink-800">
            <tr
              v-for="m in shown"
              :key="m.userId"
            >
              <td class="px-4 py-3">
                <p class="font-bold text-white">
                  {{ m.name }} <span
                    v-if="m.userId === me?.user.id"
                    class="font-medium text-ink-400"
                  >(ti)</span>
                </p>
                <p class="text-ink-300">
                  {{ m.email }}
                </p>
              </td>
              <td class="px-4 py-3">
                <USelect
                  v-if="isAdmin"
                  :model-value="m.role"
                  :items="roleItems"
                  size="sm"
                  class="w-36"
                  :loading="busy === `role-${m.userId}`"
                  :aria-label="`Vloga: ${m.name}`"
                  @update:model-value="(r) => setRole(m, r as LibraryRole)"
                />
                <span
                  v-else
                  class="capitalize text-ink-100"
                >{{ roleLabels[m.role] }}</span>
              </td>
              <td class="tabular px-4 py-3">
                <span class="text-ink-100">{{ m.activeLoans }}</span>
                <span
                  v-if="m.overdueLoans"
                  class="ml-2 font-bold text-ember"
                >{{ m.overdueLoans }} v zamudi</span>
              </td>
              <td class="px-4 py-3">
                <span
                  v-if="m.status === 'blocked'"
                  class="inline-flex flex-col"
                >
                  <UBadge
                    color="error"
                    variant="subtle"
                    label="blokiran"
                    class="w-fit"
                  />
                  <span
                    v-if="m.blockedReason"
                    class="mt-1 max-w-56 text-xs text-ink-300"
                  >{{ m.blockedReason }}</span>
                </span>
                <UBadge
                  v-else
                  color="success"
                  variant="subtle"
                  label="aktiven"
                />
              </td>
              <td class="px-4 py-3">
                <div class="flex justify-end gap-1">
                  <template v-if="canBlock(m)">
                    <UButton
                      v-if="m.status === 'blocked'"
                      size="xs"
                      color="neutral"
                      variant="soft"
                      icon="i-lucide-unlock"
                      :loading="busy === `block-${m.userId}`"
                      @click="unblock(m)"
                    >
                      Odblokiraj
                    </UButton>
                    <UButton
                      v-else
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      icon="i-lucide-ban"
                      @click="blocking = m"
                    >
                      Blokiraj
                    </UButton>
                  </template>
                  <UButton
                    v-if="isAdmin && m.userId !== me?.user.id"
                    size="xs"
                    color="error"
                    variant="ghost"
                    icon="i-lucide-user-minus"
                    :aria-label="`Odstrani: ${m.name}`"
                    @click="removing = m"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <UModal
      :open="!!blocking"
      :title="`Blokiraj: ${blocking?.name ?? ''}`"
      description="Blokiran član vidi katalog in svoje izposoje, ne more pa izposojati, rezervirati ali podaljševati."
      @update:open="(v) => !v && (blocking = null)"
    >
      <template #body>
        <UFormField label="Razlog (vidi ga član)">
          <UTextarea
            v-model="reason"
            :rows="2"
            class="w-full"
            placeholder="npr. Knjiga vrnjena poškodovana."
          />
        </UFormField>
      </template>
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            @click="blocking = null"
          >
            Prekliči
          </UButton>
          <UButton
            color="error"
            :loading="busy === `block-${blocking?.userId}`"
            @click="confirmBlock"
          >
            Blokiraj
          </UButton>
        </div>
      </template>
    </UModal>

    <UModal
      :open="!!removing"
      :title="`Odstrani: ${removing?.name ?? ''}?`"
      description="Oseba ne bo več videla te knjižnice. Njene čakajoče rezervacije se prekličejo. Člana z izposojenimi knjigami ni mogoče odstraniti."
      @update:open="(v) => !v && (removing = null)"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            @click="removing = null"
          >
            Prekliči
          </UButton>
          <UButton
            color="error"
            :loading="busy === `remove-${removing?.userId}`"
            @click="confirmRemove"
          >
            Odstrani
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
