<script setup lang="ts">
import type { Form } from '@nuxt/ui'
import type { LibraryRequestDto } from '#shared/types/dto'
import type { LibraryFormData } from '~/utils/schemas'

definePageMeta({ middleware: 'auth' })

const { $api } = useNuxtApp()
const toast = useToast()
const { data: me } = useMe()
const siteAdmin = computed(() => me.value?.user.siteAdmin ?? false)
const { data: myRequests } = useApi<LibraryRequestDto[]>('/api/library-requests', { key: 'my-library-requests', query: { mine: 'true' } })
const waiting = computed(() => myRequests.value?.find(r => r.status === 'pending'))
const title = computed(() => siteAdmin.value ? 'Nova knjižnica' : 'Prošnja za novo knjižnico')
useHead({ title: () => `${title.value} · Shelfie` })

const loading = ref(false)
const error = ref('')

async function submit(data: LibraryFormData, form: Form<LibraryFormData> | null) {
  loading.value = true
  error.value = ''
  try {
    if (siteAdmin.value) {
      const { reason: _, ...fields } = data
      const library = await $api<{ id: number, name: string }>('/api/libraries', { method: 'POST', body: fields })
      clearNuxtData('catalog-libraries')
      await refreshNuxtData(['me', 'library-directory'])
      toast.add({ title: `Knjižnica »${library.name}« je ustanovljena`, description: 'Zdaj dodaj knjige in povabi člane.', color: 'success', icon: 'i-lucide-check' })
      await navigateTo(`/?library=${library.id}`)
    }
    else {
      const request = await $api<LibraryRequestDto>('/api/library-requests', { method: 'POST', body: data })
      await refreshNuxtData('my-library-requests')
      toast.add({ title: `Prošnja za »${request.name}« je poslana`, description: 'Ko skrbnik Shelfieja odobri prošnjo, postaneš administrator knjižnice.', color: 'success', icon: 'i-lucide-send' })
      await navigateTo('/libraries')
    }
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
  <div class="page narrow">
    <PageHead
      :back="{ to: '/libraries', label: 'Knjižnice' }"
      :title="title"
      :lead="siteAdmin
        ? 'Postaneš njen administrator. Pravila lahko kadarkoli spremeniš. Veljajo za nove izposoje in podaljšanja.'
        : 'Prošnjo pregleda skrbnik Shelfieja. Ko jo odobri, lahko v novi knjižnici dodajaš knjige, člane in skrbnike.'"
    />
    <UAlert
      v-if="waiting && !siteAdmin"
      color="primary"
      variant="subtle"
      icon="i-lucide-hourglass"
      :title="`Prošnja za »${waiting.name}« že čaka na odobritev`"
      description="Počakaj na odločitev ali umakni prošnjo na strani Knjižnice."
      :actions="[{ label: 'Nazaj na knjižnice', to: '/libraries', color: 'neutral', variant: 'outline' }]"
    />
    <template v-else>
      <UAlert
        v-if="error"
        color="error"
        variant="subtle"
        :title="error"
        class="mb-6"
      />
      <LibraryForm
        v-model:loading="loading"
        :with-reason="!siteAdmin"
        :submit-label="siteAdmin ? 'Ustanovi knjižnico' : 'Pošlji prošnjo'"
        @submit="submit"
      />
    </template>
  </div>
</template>
