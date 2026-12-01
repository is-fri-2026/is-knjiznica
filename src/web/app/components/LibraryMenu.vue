<script setup lang="ts">
import type { LibraryAccess } from '#shared/utils/abilities'
import { hasRole } from '#shared/utils/roles'

const props = defineProps<{
  libraryId: number
  name: string
  membership: LibraryAccess
}>()

const links = computed(() => {
  const { libraryId, membership } = props
  const curator
    = membership.status === 'active' && hasRole(membership.role, 'curator')
  const base = libraryPath(libraryId)
  return [
    {
      label: 'Katalog knjižnice',
      to: `/?library=${libraryId}`,
      icon: 'i-lucide-library-big',
    },
    ...(curator
      ? [
          {
            label: 'Izposoja in vračilo',
            to: `${base}/desk`,
            icon: 'i-lucide-arrow-left-right',
          },
          {
            label: 'Zamude',
            to: `${base}/overdue`,
            icon: 'i-lucide-clock',
          },
          {
            label: 'Dodaj knjigo',
            to: `${base}/books/new`,
            icon: 'i-lucide-book-plus',
          },
          {
            label: 'Člani',
            to: `${base}/members`,
            icon: 'i-lucide-users',
          },
        ]
      : []),
    {
      label:
                membership.role === 'admin' && curator
                  ? 'Nastavitve'
                  : 'O knjižnici',
      to: `${base}/settings`,
      icon: 'i-lucide-info',
    },
  ]
})
</script>

<template>
  <UDropdownMenu
    :items="links"
    :modal="false"
  >
    <UButton
      variant="soft"
      size="sm"
      class="shrink-0"
      label="Meni knjižnice"
      :aria-label="`Meni knjižnice · ${name}`"
      trailing-icon="i-lucide-chevron-down"
    />
  </UDropdownMenu>
</template>
