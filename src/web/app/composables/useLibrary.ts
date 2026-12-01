import type { LibraryDetailDto, LibrarySummaryDto, UserDto } from '#shared/types/dto'
import type { LibraryAccess } from '#shared/utils/abilities'
import { hasRole } from '#shared/utils/roles'

export function useLibraryId() {
  const route = useRoute()
  return computed(() => {
    const raw = route.params.libraryId
    const id = Number(Array.isArray(raw) ? raw[0] : raw)
    return Number.isInteger(id) && id > 0 ? id : null
  })
}

export function useLibrary() {
  const libraryId = useLibraryId()
  const { loggedIn } = useUserSession()
  const { data, error, refresh, status } = useApi<LibraryDetailDto>(() => `/api/libraries/${libraryId.value}`, {
    key: computed(() => `library-${libraryId.value}`),
    immediate: loggedIn.value && libraryId.value !== null,
    watch: loggedIn.value ? [libraryId] : false,
  })

  const access = computed<LibraryAccess | null>(() =>
    data.value ? { role: data.value.myMembership.role, status: data.value.myMembership.status } : null)
  const isCurator = computed(() => !!access.value && access.value.status === 'active' && hasRole(access.value.role, 'curator'))
  const isAdmin = computed(() => !!access.value && access.value.status === 'active' && hasRole(access.value.role, 'admin'))
  const isBlocked = computed(() => access.value?.status === 'blocked')

  return { libraryId, library: data, error, refresh, status, access, isCurator, isAdmin, isBlocked }
}

export function useMe() {
  const { loggedIn } = useUserSession()
  return useApi<{ user: UserDto & { siteAdmin: boolean }, libraries: LibrarySummaryDto[], pendingLibraryRequests: number }>('/api/me', { key: 'me', immediate: loggedIn.value })
}

export const libraryPath = (libraryId: number | null, path = '') => `/libraries/${libraryId}${path}`
