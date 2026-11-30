import { eq } from 'drizzle-orm'
import type { BookSummaryDto, LoanDto, ReservationDto } from '#shared/types/dto'
import { libraries, memberships } from '../db/schema'
import { notFound } from '../utils/problem'
import type { AnyDb } from './common'
import { type BookSearch, listGenres, searchBooks } from './catalog'
import { expireHolds } from './circulation'
import { type LoanFilter, type ReservationFilter, listLoans, listReservations } from './lending'

/**
 * The member's view across every library they belong to: one catalogue and one
 * "my loans". Access is the membership itself (blocked members keep read access,
 * as with `viewCatalog` / own `viewMemberLoans`); a library the caller is not a
 * member of answers 404, like everywhere else, so it stays hidden.
 */

/** Libraries the user is a member of (active or blocked). */
export async function memberLibraryIds(db: AnyDb, userId: number) {
  const rows = await db.select({ id: memberships.libraryId }).from(memberships).where(eq(memberships.userId, userId))
  return rows.map(r => r.id)
}

/** All of the caller's libraries, or the one they asked for if they are its member. */
async function scopeFor(db: AnyDb, userId: number, libraryId?: number) {
  const ids = await memberLibraryIds(db, userId)
  if (libraryId === undefined) return ids
  if (!ids.includes(libraryId)) throw notFound('Te knjižnice ni.')
  return [libraryId]
}

const emptyPage = { items: [], total: 0 }

/** Story 1 across libraries: search every catalogue the caller can read. */
export async function searchMyCatalog(db: AnyDb, userId: number, search: BookSearch & { libraryId?: number }): Promise<{ items: BookSummaryDto[], total: number }> {
  const ids = await scopeFor(db, userId, search.libraryId)
  if (!ids.length) return emptyPage
  // Holds past their pick-up date expire lazily before availability is shown (rule 6).
  for (const id of ids) await expireHolds(db, id)
  return searchBooks(db, ids, userId, search)
}

/** Genres with counts over the caller's libraries (or one of them). */
export async function listMyGenres(db: AnyDb, userId: number, libraryId?: number) {
  const ids = await scopeFor(db, userId, libraryId)
  return ids.length ? listGenres(db, ids) : []
}

/**
 * The logged-out visitor's catalogue: every library's books, read-only. Borrowing
 * and reserving still need a login and a membership; the book summaries carry no
 * one's loans or reservations.
 */
async function publicScope(db: AnyDb, libraryId?: number) {
  const rows = await db.select({ id: libraries.id }).from(libraries)
  const ids = rows.map(r => r.id)
  if (libraryId === undefined) return ids
  if (!ids.includes(libraryId)) throw notFound('Te knjižnice ni.')
  return [libraryId]
}

/** Story 1 for a logged-out visitor: search the catalogues of all libraries. */
export async function searchPublicCatalog(db: AnyDb, search: BookSearch & { libraryId?: number }): Promise<{ items: BookSummaryDto[], total: number }> {
  const ids = await publicScope(db, search.libraryId)
  if (!ids.length) return emptyPage
  for (const id of ids) await expireHolds(db, id)
  return searchBooks(db, ids, null, search)
}

/** Genres with counts over all libraries (or one), for a logged-out visitor. */
export async function listPublicGenres(db: AnyDb, libraryId?: number) {
  const ids = await publicScope(db, libraryId)
  return ids.length ? listGenres(db, ids) : []
}

/** Story 4 across libraries: the caller's own loans, each with its library's renewal rules. */
export async function listMyLoans(db: AnyDb, userId: number, opts: { libraryId?: number, filter: LoanFilter, limit: number, offset: number }): Promise<{ items: LoanDto[], total: number }> {
  const ids = await scopeFor(db, userId, opts.libraryId)
  if (!ids.length) return emptyPage
  return listLoans(db, ids, { userId, filter: opts.filter, limit: opts.limit, offset: opts.offset })
}

/** Story 5 across libraries: the caller's own reservations with queue positions. */
export async function listMyReservations(db: AnyDb, userId: number, opts: { libraryId?: number, filter: ReservationFilter, limit: number, offset: number }): Promise<{ items: ReservationDto[], total: number }> {
  const ids = await scopeFor(db, userId, opts.libraryId)
  if (!ids.length) return emptyPage
  for (const id of ids) await expireHolds(db, id)
  return listReservations(db, ids, { userId, filter: opts.filter, limit: opts.limit, offset: opts.offset })
}
