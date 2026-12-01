<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import type { BookFormData } from '~/utils/schemas'

definePageMeta({ middleware: 'auth' })
useHead({ title: 'Dodaj knjigo · Shelfie' })

const { $api } = useNuxtApp()
const toast = useToast()
const { libraryId, isCurator, refresh: refreshLibrary } = useLibrary()
const { data: genres } = useApi<{ genre: string }[]>(() => `/api/libraries/${libraryId.value}/genres`)
const loading = ref(false)

async function create(data: BookFormData, form: Form<BookFormData> | null) {
  loading.value = true
  try {
    const book = await $api<{ id: number, title: string }>(`/api/libraries/${libraryId.value}/books`, {
      method: 'POST',
      body: { ...data, isbn: data.isbn || null, genre: data.genre || null, description: data.description || null, coverUrl: data.coverUrl || null },
    })
    toast.add({ title: `»${book.title}« je v katalogu`, color: 'success', icon: 'i-lucide-check' })
    refreshLibrary()
    await navigateTo(libraryPath(libraryId.value, `/books/${book.id}`))
  }
  catch (e) {
    const fields = toFormErrors(e)
    if (fields.length) form?.setErrors(fields)
    toast.add({ title: 'Knjige ni bilo mogoče dodati', description: problemMessage(e), color: 'error' })
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="page medium">
    <PageHead
      :back="{ to: `/?library=${libraryId}`, label: 'Katalog' }"
      title="Dodaj knjigo"
      lead="Knjiga je naslov v katalogu, izvodi pa fizične knjige na polici. Vsak izvod ima svojo oznako z nalepke."
    />
    <UAlert
      v-if="!isCurator"
      color="neutral"
      variant="subtle"
      title="Knjige dodajajo skrbniki knjižnice."
    />
    <div
      v-else
    >
      <BookForm
        v-model:loading="loading"
        :genres="(genres ?? []).map(g => g.genre)"
        with-copies
        submit-label="Dodaj v katalog"
        @submit="create"
      />
    </div>
  </div>
</template>
