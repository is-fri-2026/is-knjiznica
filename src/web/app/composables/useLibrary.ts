import type { LibraryDetailDto, LibrarySummaryDto, UserDto } from '#shared/types/dto'
import type { LibraryAccess } from '#shared/utils/abilities'
import { hasRole } from '#shared/utils/roles'

/** The `[libraryId]` of the current route, or null outside a library. */
export function useLibraryId() {
  const route = useRoute()
  return computed(() => {
    const raw = route.params.libraryId
    const id = Number(Array.isArray(raw) ? raw[0] : raw)
    return Number.isInteger(id) && id > 0 ? id : null
  })
}

/** The current library with the caller's membership; shared by the layout and pages. */
export function useLibrary() {
  const libraryId = useLibraryId()
  const { data, error, refresh, status } = useApi<LibraryDetailDto>(() => `/api/libraries/${libraryId.value}`, {
    key: computed(() => `library-${libraryId.value}`),
    immediate: libraryId.value !== null,
    watch: [libraryId],
  })

  const access = computed<LibraryAccess | null>(() =>
    data.value ? { role: data.value.myMembership.role, status: data.value.myMembership.status } : null)
  const isCurator = computed(() => !!access.value && access.value.status === 'active' && hasRole(access.value.role, 'curator'))
  const isAdmin = computed(() => !!access.value && access.value.status === 'active' && hasRole(access.value.role, 'admin'))
  const isBlocked = computed(() => access.value?.status === 'blocked')

  return { libraryId, library: data, error, refresh, status, access, isCurator, isAdmin, isBlocked }
}

/** The signed-in user and every library they belong to. */
export function useMe() {
  return useApi<{ user: UserDto, libraries: LibrarySummaryDto[] }>('/api/me', { key: 'me' })
}

/** Base path of the current library's pages. */
export const libraryPath = (libraryId: number | null, path = '') => `/libraries/${libraryId}${path}`
