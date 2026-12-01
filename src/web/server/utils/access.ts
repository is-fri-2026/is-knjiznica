import type { H3Event } from 'h3'
import { and, eq } from 'drizzle-orm'
import { libraries, memberships } from '../db/schema'
import type { LibraryAccess } from '#shared/utils/abilities'

export async function getLibraryAccess(userId: number, libraryId: number, db: Db | Tx = useDb()): Promise<LibraryAccess | null> {
  const [row] = await db
    .select({ role: memberships.role, status: memberships.status })
    .from(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.libraryId, libraryId)))
    .limit(1)
  return row ?? null
}

/** Cache membership per request. A missing membership gives 404 for member-only abilities. */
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

export async function getLibraryOr404(libraryId: number) {
  const [row] = await useDb().select({ id: libraries.id }).from(libraries).where(eq(libraries.id, libraryId)).limit(1)
  if (!row) throw notFound('Te knjižnice ni.')
  return row
}
