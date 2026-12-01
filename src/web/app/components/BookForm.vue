<script setup lang="ts">
import type { Form, FormSubmitEvent } from '@nuxt/ui'
import { bookFormSchema, type BookFormData } from '~/utils/schemas'

const props = defineProps<{
  initial?: Partial<BookFormData> & { id?: number }
  genres: string[]
  withCopies?: boolean
  submitLabel: string
}>()
const emit = defineEmits<{
  submit: [data: BookFormData, form: Form<BookFormData> | null]
}>()
const loading = defineModel<boolean>('loading', { default: false })

const fields = reactive({
  title: props.initial?.title ?? '',
  authors: props.initial?.authors ?? '',
  isbn: props.initial?.isbn ?? '',
  genre: props.initial?.genre ?? '',
  language: props.initial?.language ?? 'sl',
  publishedYear: props.initial?.publishedYear ?? (null as number | null),
  description: props.initial?.description ?? '',
  coverUrl: props.initial?.coverUrl ?? '',
  copyLabels: [] as string[],
})
const cover = computed({
  get: () => fields.coverUrl,
  set: (v: string) => (fields.coverUrl = v),
})
const labels = computed({
  get: () => fields.copyLabels,
  set: (v: string[]) => (fields.copyLabels = v),
})
const form = useTemplateRef<Form<BookFormData>>('form')

const languageItems = [
  { label: 'slovenščina', value: 'sl' },
  { label: 'angleščina', value: 'en' },
  { label: 'nemščina', value: 'de' },
  { label: 'hrvaščina', value: 'hr' },
  { label: 'srbščina', value: 'sr' },
  { label: 'italijanščina', value: 'it' },
  { label: 'francoščina', value: 'fr' },
  { label: 'španščina', value: 'es' },
]

const preview = computed(() => ({
  id: props.initial?.id ?? 0,
  title: fields.title || 'Naslov knjige',
  authors: fields.authors || 'Avtor',
  genre: fields.genre,
  coverUrl: fields.coverUrl || null,
}))

function onSubmit(event: FormSubmitEvent<BookFormData>) {
  emit(
    'submit',
    {
      ...event.data,
      copyLabels: fields.copyLabels
        .map(l => l.trim().toUpperCase())
        .filter(Boolean),
    },
    form.value,
  )
}
</script>

<template>
  <div class="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_240px]">
    <UForm
      ref="form"
      :schema="bookFormSchema"
      :state="fields"
      class="space-y-5"
      @submit="onSubmit"
    >
      <UFormField
        label="Naslov"
        name="title"
        required
      >
        <UInput
          v-model="fields.title"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Avtorji"
        name="authors"
        required
        help="Več avtorjev loči z vejico."
      >
        <UInput
          v-model="fields.authors"
          size="lg"
          class="w-full"
        />
      </UFormField>
      <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <UFormField
          label="ISBN"
          name="isbn"
          help="10 ali 13 števk; vezaji niso pomembni. Prazno, če ga ni."
        >
          <UInput
            v-model="fields.isbn"
            size="lg"
            class="w-full"
            :ui="{ base: 'font-mono' }"
            inputmode="numeric"
          />
        </UFormField>
        <UFormField
          label="Leto izida"
          name="publishedYear"
        >
          <UInputNumber
            v-model="fields.publishedYear"
            :min="0"
            :max="3000"
            :format-options="{ useGrouping: false }"
            size="lg"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Žanr"
          name="genre"
          help="Knjige istega žanra so na katalogu v isti vrsti."
        >
          <UInputMenu
            v-model="fields.genre"
            :items="genres"
            create-item
            size="lg"
            class="w-full"
            @create="(g: string) => (fields.genre = g)"
          />
        </UFormField>
        <UFormField
          label="Jezik"
          name="language"
        >
          <USelect
            v-model="fields.language"
            :items="languageItems"
            :content="{ bodyLock: false }"
            size="lg"
            class="w-full"
          />
        </UFormField>
      </div>
      <UFormField
        label="Opis"
        name="description"
        help="Kratek opis pomaga pri iskanju (in kasneje pri iskanju z opisom)."
      >
        <UTextarea
          v-model="fields.description"
          :rows="4"
          autoresize
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Naslovnica (URL slike)"
        name="coverUrl"
        help="Neobvezno. Brez slike Shelfie nariše naslovnico sam."
      >
        <UInput
          v-model="cover"
          class="w-full"
          placeholder="https://…"
        />
      </UFormField>
      <UFormField
        v-if="withCopies"
        label="Izvodi"
        name="copyLabels"
        help="Oznake z nalepk, npr. D-041. Vpiši in pritisni Enter."
      >
        <UInputTags
          v-model="labels"
          class="w-full"
          placeholder="D-041"
          :ui="{ item: 'font-mono' }"
        />
      </UFormField>
      <UButton
        type="submit"
        size="xl"
        :loading="loading"
      >
        {{ submitLabel }}
      </UButton>
    </UForm>

    <aside class="order-first lg:order-none">
      <div class="mx-auto w-44 lg:sticky lg:top-8 lg:w-full">
        <BookCover :book="preview" />
        <p class="mt-3 text-center text-xs text-ink-400">
          Naslovnica nastane iz naslova in žanra.
        </p>
      </div>
    </aside>
  </div>
</template>
