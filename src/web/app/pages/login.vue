<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Prijava · Shelfie' })

const route = useRoute()
const { fetch: refreshSession } = useUserSession()

const schema = z.object({
  email: z.string().trim().min(1, 'Vpiši e-naslov.'),
  password: z.string().min(1, 'Vpiši geslo.'),
})
const state = reactive({ email: '', password: '' })
const error = ref('')
const loading = ref(false)

async function submit(event: FormSubmitEvent<z.output<typeof schema>>) {
  error.value = ''
  loading.value = true
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: event.data })
    await refreshSession()
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : '/'
    await navigateTo(redirect)
  }
  catch (e) {
    error.value = problemMessage(e)
  }
  finally {
    loading.value = false
  }
}

const demo = ['cene@shelfie.test', 'bojan@shelfie.test', 'ana@shelfie.test', 'eva@shelfie.test', 'dasa@shelfie.test', 'filip@shelfie.test', 'gaja@shelfie.test']
function useDemo(email: string) {
  state.email = email
  state.password = 'shelfie-demo'
}
</script>

<template>
  <div>
    <h1 class="font-display text-4xl leading-tight text-ink-50">
      Prijava v knjižnico
    </h1>
    <p class="mt-3 text-ink-300">
      Preveri svoje izposoje, rezervacije in roke vračila.
    </p>

    <UForm
      :schema="schema"
      :state="state"
      class="mt-8 space-y-5"
      @submit="submit"
    >
      <UFormField
        label="E-naslov"
        name="email"
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="email"
          size="xl"
          class="w-full"
          placeholder="ime@dom.si"
        />
      </UFormField>
      <UFormField
        label="Geslo"
        name="password"
      >
        <UInput
          v-model="state.password"
          type="password"
          autocomplete="current-password"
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
        Prijava
      </UButton>
    </UForm>

    <p class="mt-6 text-sm text-ink-300">
      Še nimaš računa?
      <NuxtLink
        to="/register"
        class="font-bold text-brass-400 underline hover:text-brass-300"
      >
        Ustvari ga
      </NuxtLink>
    </p>

    <details class="mt-7 border-t border-ink-700 pt-4">
      <summary class="cursor-pointer text-sm font-medium text-ink-200">
        Preizkusi demo račun
      </summary>
      <div class="mt-3 flex flex-wrap gap-2">
        <UButton
          v-for="email in demo"
          :key="email"
          size="xs"
          color="neutral"
          variant="soft"
          class="font-mono"
          @click="useDemo(email)"
        >
          {{ email.split('@')[0] }}
        </UButton>
      </div>
    </details>
  </div>
</template>
