<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import type { LibraryFormData } from '~/utils/schemas'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Nova knjižnica · Shelfie' })

const { $api } = useNuxtApp()
const toast = useToast()
const loading = ref(false)
const error = ref('')

async function create(data: LibraryFormData, form: Form<LibraryFormData> | null) {
  loading.value = true
  error.value = ''
  try {
    const library = await $api<{ id: number, name: string }>('/api/libraries', { method: 'POST', body: data })
    await refreshNuxtData('me')
    toast.add({ title: `Knjižnica »${library.name}« je ustanovljena`, description: 'Zdaj dodaj knjige in povabi člane.', color: 'success', icon: 'i-lucide-check' })
    await navigateTo(libraryPath(library.id))
  }
  catch (e) {
    const fields = toFormErrors(e)
    if (fields.length) form?.setErrors(fields)
    else error.value = problemMessage(e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="max-w-3xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <UButton
      to="/libraries?all"
      color="neutral"
      variant="link"
      icon="i-lucide-arrow-left"
      class="-ml-2.5"
    >
      Moje knjižnice
    </UButton>
    <h1 class="font-display mt-3 text-4xl text-white">
      Ustanovi knjižnico
    </h1>
    <p class="mt-3 text-ink-300">
      Postaneš njen administrator. Pravila lahko kadarkoli spremeniš; veljajo za nove izposoje in podaljšanja.
    </p>
    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      :title="error"
      class="mt-6"
    />
    <div class="mt-8">
      <LibraryForm
        v-model:loading="loading"
        submit-label="Ustanovi knjižnico"
        @submit="create"
      />
    </div>
  </div>
</template>
