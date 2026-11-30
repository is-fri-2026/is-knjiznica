import type { User } from '#auth-utils'
import type { H3Event } from 'h3'

/**
 * The caller, from `Authorization: Bearer <jwt>` (mobile, agent) or the
 * session cookie (web). A bearer header that is present but invalid is never
 * silently replaced by the cookie.
 */
export async function getAuthUser(event: H3Event): Promise<User | null> {
  if (event.context.authUser !== undefined) return event.context.authUser

  const header = getRequestHeader(event, 'authorization')
  let user: User | null
  if (header) {
    const [scheme, token] = header.split(' ')
    user = scheme?.toLowerCase() === 'bearer' && token ? await verifyAccessToken(token) : null
  }
  else {
    user = (await getUserSession(event)).user ?? null
  }

  event.context.authUser = user
  return user
}

/**
 * The caller, or 401 Problem Details. Call it before `authorize(event, …)`:
 * nuxt-authorization answers guests with 403, the API contract wants 401.
 */
export async function requireAuthUser(event: H3Event): Promise<User> {
  const user = await getAuthUser(event)
  if (!user) throw unauthorized()
  return user
}

/**
 * For endpoints a logged-out visitor may also call (the public catalogue): the
 * caller, or null with no credentials at all. A bearer token that was sent but
 * is invalid or expired still answers 401, so a client never mistakes an
 * expired login for the public view.
 */
export async function getOptionalAuthUser(event: H3Event): Promise<User | null> {
  const user = await getAuthUser(event)
  if (!user && getRequestHeader(event, 'authorization')) throw unauthorized()
  return user
}

declare module 'h3' {
  interface H3EventContext {
    authUser?: User | null
    requestId?: string
  }
}
