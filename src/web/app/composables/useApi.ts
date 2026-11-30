import type { UseFetchOptions } from 'nuxt/app'

/** `useFetch` through `$api` (401 → login, Problem Details in `error.value.data`). */
export function useApi<T>(url: string | (() => string), options?: UseFetchOptions<T>) {
  return useFetch(url, { ...options, $fetch: useNuxtApp().$api as typeof $fetch })
}
