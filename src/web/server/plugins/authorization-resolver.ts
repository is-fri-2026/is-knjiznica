/** nuxt-authorization resolves the caller the same way as the rest of the API (bearer token or session cookie). */
export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    event.context.$authorization = {
      resolveServerUser: () => getAuthUser(event),
    }
  })
})
