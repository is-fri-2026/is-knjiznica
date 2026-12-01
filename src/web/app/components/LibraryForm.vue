<script setup lang="ts">
import type { Form, FormSubmitEvent } from '@nuxt/ui'
import type { LibraryFormData } from '~/utils/schemas'

const props = defineProps<{
  withReason?: boolean
  initial?: {
    name: string
    description: string | null
    loanDays: number
    maxLoans: number
    maxRenewals: number
    holdDays: number
  }
  submitLabel: string
  disabled?: boolean
}>()
const emit = defineEmits<{
  submit: [data: Schema, form: Form<Schema> | null]
}>()

const schema = computed(() =>
  props.withReason ? libraryRequestFormSchema : libraryFormSchema,
)
type Schema = LibraryFormData

const state = reactive({
  name: props.initial?.name ?? '',
  description: props.initial?.description ?? '',
  loanDays: props.initial?.loanDays ?? 21,
  maxLoans: props.initial?.maxLoans ?? 3,
  maxRenewals: props.initial?.maxRenewals ?? 2,
  holdDays: props.initial?.holdDays ?? 3,
  reason: '',
})
const form = useTemplateRef<Form<Schema>>('form')
const loading = defineModel<boolean>('loading', { default: false })

function onSubmit(event: FormSubmitEvent<Schema>) {
  emit('submit', event.data, form.value)
}

const rules = [
  {
    key: 'loanDays',
    label: 'Trajanje izposoje',
    unit: 'dni',
    help: 'Rok vračila je danes + toliko dni; podaljšanje ga premakne za enako.',
  },
  {
    key: 'maxLoans',
    label: 'Največ hkratnih izposoj',
    unit: 'knjig',
    help: 'Na člana, hkrati.',
  },
  {
    key: 'maxRenewals',
    label: 'Največ podaljšanj',
    unit: 'krat',
    help: '0 pomeni brez podaljševanja.',
  },
  {
    key: 'holdDays',
    label: 'Rok za prevzem rezervacije',
    unit: 'dni',
    help: 'Toliko časa vrnjen izvod čaka prvega v vrsti.',
  },
] as const
</script>

<template>
  <UForm
    ref="form"
    :schema="schema"
    :state="state"
    :disabled="disabled"
    class="space-y-8"
    @submit="onSubmit"
  >
    <div class="space-y-5">
      <UFormField
        label="Ime knjižnice"
        name="name"
        required
      >
        <UInput
          v-model="state.name"
          size="xl"
          class="w-full"
          placeholder="npr. Knjižnica Doma Ivana Cankarja"
        />
      </UFormField>
      <UFormField
        label="Opis"
        name="description"
        help="Kje je polica, kdaj je skrbnik tam, kaj zbirate."
      >
        <UTextarea
          v-model="state.description"
          :rows="3"
          autoresize
          class="w-full"
        />
      </UFormField>
      <UFormField
        v-if="withReason"
        label="Za koga je knjižnica?"
        name="reason"
        help="Opiši, kdo si bo izposojal, kje so knjige in približno koliko jih je. Odgovor prebere skrbnik Shelfieja."
        required
      >
        <UTextarea
          v-model="state.reason"
          :rows="3"
          autoresize
          class="w-full"
          placeholder="npr. Za stanovalce 2. nadstropja, okoli 60 knjig na polici v skupnem prostoru."
        />
      </UFormField>
    </div>

    <fieldset>
      <legend class="font-display text-xl text-ink-50">
        Pravila izposoje
      </legend>
      <div class="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <UFormField
          v-for="r in rules"
          :key="r.key"
          :label="r.label"
          :name="r.key"
          :help="r.help"
        >
          <div class="flex items-center gap-3">
            <UInputNumber
              v-model="state[r.key]"
              :min="r.key === 'maxRenewals' ? 0 : 1"
              :max="365"
              class="w-36"
            />
            <span class="text-sm text-ink-300">{{ r.unit }}</span>
          </div>
        </UFormField>
      </div>
    </fieldset>

    <UButton
      v-if="!disabled"
      type="submit"
      size="xl"
      :loading="loading"
    >
      {{ submitLabel }}
    </UButton>
  </UForm>
</template>
