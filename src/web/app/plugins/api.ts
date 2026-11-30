/**
 * `$api`: `$fetch` for our own API. Forwards the session cookie during SSR and,
 * when the session has expired (401), clears it and sends the user to /login.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const { clear } = useUserSession()
  const headers = useRequestHeaders(['cookie'])

  const api = $fetch.create({
    headers,
    async onResponseError({ response }) {
      if (response.status === 401) {
        await clear()
        await nuxtApp.runWithContext(() => navigateTo('/login'))
      }
    },
  })

  return { provide: { api } }
})
