<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import type { BookDetailDto } from '#shared/types/dto'
import type { BookFormData } from '~/utils/schemas'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { $api } = useNuxtApp()
const toast = useToast()
const { libraryId, isCurator } = useLibrary()
const bookId = computed(() => Number(route.params.bookId))
const { data: book } = useApi<BookDetailDto>(() => `/api/libraries/${libraryId.value}/books/${bookId.value}`, { key: computed(() => `book-${libraryId.value}-${bookId.value}`) })
const { data: genres } = useApi<{ genre: string }[]>(() => `/api/libraries/${libraryId.value}/genres`)
useHead({ title: () => (book.value ? `Uredi: ${book.value.title} · Shelfie` : 'Uredi knjigo · Shelfie') })
const loading = ref(false)

async function save(data: BookFormData, form: Form<BookFormData> | null) {
  loading.value = true
  try {
    const { copyLabels: _, ...fields } = data
    await $api(`/api/libraries/${libraryId.value}/books/${bookId.value}`, {
      method: 'PATCH',
      body: { ...fields, isbn: fields.isbn || null, genre: fields.genre || null, description: fields.description || null, coverUrl: fields.coverUrl || null },
    })
    await refreshNuxtData(`book-${libraryId.value}-${bookId.value}`)
    toast.add({ title: 'Spremembe so shranjene', color: 'success', icon: 'i-lucide-check' })
    await navigateTo(libraryPath(libraryId.value, `/books/${bookId.value}`))
  }
  catch (e) {
    const errors = toFormErrors(e)
    if (errors.length) form?.setErrors(errors)
    toast.add({ title: 'Ni šlo', description: problemMessage(e), color: 'error' })
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="max-w-5xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
    <UButton
      :to="libraryPath(libraryId, `/books/${bookId}`)"
      color="neutral"
      variant="link"
      icon="i-lucide-arrow-left"
      class="-ml-2.5"
    >
      {{ book?.title ?? 'Knjiga' }}
    </UButton>
    <h1 class="font-display mt-3 text-4xl text-white">
      Uredi knjigo
    </h1>
    <UAlert
      v-if="!isCurator"
      class="mt-6"
      color="neutral"
      variant="subtle"
      title="Knjige urejajo skrbniki knjižnice."
    />
    <div
      v-else-if="book"
      class="mt-8"
    >
      <BookForm
        v-model:loading="loading"
        :initial="{ id: book.id, title: book.title, authors: book.authors, isbn: book.isbn ?? '', genre: book.genre ?? '', language: book.language ?? 'sl', publishedYear: book.publishedYear, description: book.description ?? '', coverUrl: book.coverUrl ?? '' }"
        :genres="(genres ?? []).map(g => g.genre)"
        submit-label="Shrani spremembe"
        @submit="save"
      />
    </div>
  </div>
</template>
