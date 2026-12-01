<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import type { LibraryFormData } from '~/utils/schemas'

definePageMeta({ middleware: 'auth' })

const { $api } = useNuxtApp()
const toast = useToast()
const { data: me } = useMe()
const { libraryId, library, isAdmin, refresh } = useLibrary()
useHead({ title: () => (isAdmin.value ? 'Nastavitve knjižnice · Shelfie' : 'O knjižnici · Shelfie') })

const saving = ref(false)
async function save(data: LibraryFormData, form: Form<LibraryFormData> | null) {
  saving.value = true
  try {
    await $api(`/api/libraries/${libraryId.value}`, { method: 'PATCH', body: { ...data, description: data.description || null } })
    await Promise.all([refresh(), refreshNuxtData('me')])
    toast.add({ title: 'Nastavitve so shranjene', color: 'success', icon: 'i-lucide-check' })
  }
  catch (e) {
    const errors = toFormErrors(e)
    if (errors.length) form?.setErrors(errors)
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    saving.value = false
  }
}

const confirmName = ref('')
const deleting = ref(false)
async function deleteLibrary() {
  deleting.value = true
  try {
    await $api(`/api/libraries/${libraryId.value}`, { method: 'DELETE' })
    await refreshNuxtData('me')
    toast.add({ title: 'Knjižnica je izbrisana', color: 'success' })
    await navigateTo('/libraries')
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    deleting.value = false
  }
}

const leaving = ref(false)
async function leave() {
  leaving.value = true
  try {
    await $api(`/api/libraries/${libraryId.value}/members/${me.value!.user.id}`, { method: 'DELETE' })
    await refreshNuxtData('me')
    toast.add({ title: 'Zapustil si knjižnico', color: 'success' })
    await navigateTo('/libraries')
  }
  catch (e) {
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    leaving.value = false
  }
}
</script>

<template>
  <div class="page narrow">
    <PageHead
      :title="isAdmin ? 'Nastavitve knjižnice' : 'O knjižnici'"
      :eyebrow="library?.name"
      :lead="isAdmin ? 'Ime, opis in pravila izposoje. Nova pravila veljajo za nove izposoje in podaljšanja.' : undefined"
    />

    <template v-if="library">
      <div v-if="isAdmin">
        <LibraryForm
          v-model:loading="saving"
          :initial="{ name: library.name, description: library.description, loanDays: library.loanDays, maxLoans: library.maxLoans, maxRenewals: library.maxRenewals, holdDays: library.holdDays }"
          submit-label="Shrani nastavitve"
          @submit="save"
        />
      </div>
      <template v-else>
        <p class="text-xl text-ink-100">
          {{ library.name }}
        </p>
        <p
          v-if="library.description"
          class="mt-2 max-w-[65ch] text-ink-300"
        >
          {{ library.description }}
        </p>
        <dl class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="rule">
            <dt>Trajanje izposoje</dt><dd>{{ library.loanDays }} dni</dd>
          </div>
          <div class="rule">
            <dt>Največ hkratnih izposoj</dt><dd>{{ library.maxLoans }}</dd>
          </div>
          <div class="rule">
            <dt>Največ podaljšanj</dt><dd>{{ library.maxRenewals }}</dd>
          </div>
          <div class="rule">
            <dt>Rok za prevzem rezervacije</dt><dd>{{ library.holdDays }} dni</dd>
          </div>
        </dl>
        <p class="mt-6 text-sm text-ink-400">
          Pravila nastavlja administrator knjižnice. Zamudnin ni; kdor zamuja, si ne more izposoditi novih knjig.
        </p>
      </template>

      <section class="page-section rounded-[var(--panel-radius)] border border-ember/40 p-6">
        <h2 class="font-display text-xl text-ember">
          {{ isAdmin ? 'Izbriši knjižnico' : 'Zapusti knjižnico' }}
        </h2>
        <template v-if="isAdmin">
          <p class="mt-2 text-ink-200">
            Izbrišejo se vse knjige, izvodi, izposoje in rezervacije. Tega ni mogoče razveljaviti. Za potrditev vpiši ime knjižnice.
          </p>
          <div class="mt-4 flex flex-wrap gap-3">
            <UInput
              v-model="confirmName"
              :placeholder="library.name"
              class="w-full sm:w-80"
              :aria-label="`Vpiši ${library.name} za potrditev`"
            />
            <UButton
              color="error"
              :disabled="confirmName !== library.name"
              :loading="deleting"
              @click="deleteLibrary"
            >
              Izbriši za vedno
            </UButton>
          </div>
        </template>
        <template v-else>
          <p class="mt-2 text-ink-200">
            Knjižnice ne vidiš več, čakajoče rezervacije se prekličejo. Najprej vrni vse izposojene knjige.
          </p>
          <UButton
            class="mt-4"
            color="error"
            variant="soft"
            :loading="leaving"
            @click="leave"
          >
            Zapusti knjižnico
          </UButton>
        </template>
      </section>
    </template>
  </div>
</template>

<style scoped>
.rule { border: 1px solid var(--color-ink-800); border-radius: 1rem; padding: 1rem 1.25rem; background: color-mix(in oklab, var(--color-ink-900) 60%, transparent); }
.rule dt { font-size: 0.875rem; color: var(--color-ink-300); }
.rule dd { margin-top: 0.25rem; font-family: var(--font-display); font-size: 1.75rem; color: #fff; }
</style>
