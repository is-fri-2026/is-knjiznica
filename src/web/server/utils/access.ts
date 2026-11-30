import type { H3Event } from 'h3'
import { and, eq } from 'drizzle-orm'
import { memberships } from '../db/schema'
import type { LibraryAccess } from '#shared/utils/abilities'

/** The user's membership in the library, or null if they are not a member. */
export async function getLibraryAccess(userId: number, libraryId: number, db: Db | Tx = useDb()): Promise<LibraryAccess | null> {
  const [row] = await db
    .select({ role: memberships.role, status: memberships.status })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.libraryId, libraryId)))
    .limit(1)
  return row ?? null
}

/**
 * The caller and their membership in `libraryId` (cached per request).
 * Pass the result to `authorize(event, ability, access, ...)`; a null access
 * makes every library ability answer 404.
 */
export async function requireLibraryAccess(event: H3Event, libraryId: number) {
  const user = await requireAuthUser(event)
  const cache = (event.context.libraryAccess ??= new Map<number, LibraryAccess | null>())
  if (!cache.has(libraryId)) cache.set(libraryId, await getLibraryAccess(user.id, libraryId))
  return { user, access: cache.get(libraryId)! }
}

declare module 'h3' {
  interface H3EventContext {
    libraryAccess?: Map<number, LibraryAccess | null>
  }
}
