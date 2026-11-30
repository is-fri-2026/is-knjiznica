<script setup lang="ts">
import { z } from 'zod'
import type { Form, FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Nov račun · Shelfie' })

const { fetch: refreshSession } = useUserSession()

const schema = z.object({
  name: z.string().trim().min(1, 'Vpiši ime.').max(80),
  email: z.email('Vpiši veljaven e-naslov.'),
  password: z.string().min(8, 'Geslo mora imeti vsaj 8 znakov.'),
})
type Schema = z.output<typeof schema>
const state = reactive({ name: '', email: '', password: '' })
const form = useTemplateRef<Form<Schema>>('form')
const error = ref('')
const loading = ref(false)

async function submit(event: FormSubmitEvent<Schema>) {
  error.value = ''
  loading.value = true
  try {
    await $fetch('/api/auth/register', { method: 'POST', body: event.data })
    await refreshSession()
    await navigateTo('/libraries')
  }
  catch (e) {
    const fieldErrors = toFormErrors(e)
    if (fieldErrors.length) form.value?.setErrors(fieldErrors)
    else error.value = problemMessage(e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="font-display text-4xl leading-tight text-white">
      Nov račun, nova izkaznica.
    </h1>
    <p class="mt-3 text-ink-300">
      Z računom se pridružiš knjižnici svojega doma ali kluba, ali pa ustanoviš svojo.
    </p>

    <UForm
      ref="form"
      :schema="schema"
      :state="state"
      class="mt-8 space-y-5"
      @submit="submit"
    >
      <UFormField
        label="Ime in priimek"
        name="name"
      >
        <UInput
          v-model="state.name"
          autocomplete="name"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="E-naslov"
        name="email"
        help="Skrbnik te bo v knjižnico dodal s tem naslovom."
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="email"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Geslo"
        name="password"
        help="Vsaj 8 znakov."
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="new-password"
          size="xl"
          class="w-full"
        />
      </UFormField>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        :title="error"
        icon="i-lucide-circle-alert"
      />
      <UButton
        type="submit"
        size="xl"
        block
        :loading="loading"
      >
        Ustvari račun
      </UButton>
    </UForm>

    <p class="mt-6 text-sm text-ink-300">
      Račun že imaš?
      <NuxtLink
        to="/login"
        class="font-bold text-sakura-400 underline hover:text-sakura-300"
      >
        Prijavi se
      </NuxtLink>
    </p>
  </div>
</template>
