import { eq } from 'drizzle-orm'
import type { BookSummaryDto, LoanDto, ReservationDto } from '#shared/types/dto'
import { libraries, memberships } from '../db/schema'
import { notFound } from '../utils/problem'
import type { AnyDb } from './common'
import { type BookSearch, listGenres, searchBooks } from './catalog'
import { expireHolds } from './circulation'
import { type LoanFilter, type ReservationFilter, listLoans, listReservations } from './lending'

async function scopeFor(db: AnyDb, userId: number, libraryId?: number) {
  const rows = await db.select({ id: memberships.libraryId }).from(memberships).where(eq(memberships.userId, userId))
  const ids = rows.map(r => r.id)
  if (libraryId === undefined) return ids
  if (!ids.includes(libraryId)) throw notFound('Te knjižnice ni.')
  return [libraryId]
}

const emptyPage = { items: [], total: 0 }

export async function listCatalogLibraries(db: AnyDb) {
  return db.select({ id: libraries.id, name: libraries.name }).from(libraries)
    .orderBy(libraries.name, libraries.id)
}

export async function searchCatalog(db: AnyDb, userId: number | null, search: BookSearch & { libraryId?: number }): Promise<{ items: BookSummaryDto[], total: number }> {
  const ids = await publicScope(db, search.libraryId)
  if (!ids.length) return emptyPage
  // Holds past their pick-up date expire lazily before availability is shown (rule 6).
  for (const id of ids) await expireHolds(db, id)
  return searchBooks(db, ids, userId, search)
}

async function publicScope(db: AnyDb, libraryId?: number) {
  const rows = await db.select({ id: libraries.id }).from(libraries)
    .where(libraryId === undefined ? undefined : eq(libraries.id, libraryId))
  if (libraryId !== undefined && !rows.length) throw notFound('Te knjižnice ni.')
  return rows.map(r => r.id)
}

export async function listPublicGenres(db: AnyDb, libraryId?: number) {
  const ids = await publicScope(db, libraryId)
  return ids.length ? listGenres(db, ids) : []
}

export async function listMyLoans(db: AnyDb, userId: number, opts: { libraryId?: number, filter: LoanFilter, limit: number, offset: number }): Promise<{ items: LoanDto[], total: number }> {
  const ids = await scopeFor(db, userId, opts.libraryId)
  if (!ids.length) return emptyPage
  return listLoans(db, ids, { userId, filter: opts.filter, limit: opts.limit, offset: opts.offset })
}

export async function listMyReservations(db: AnyDb, userId: number, opts: { libraryId?: number, filter: ReservationFilter, limit: number, offset: number }): Promise<{ items: ReservationDto[], total: number }> {
  const ids = await scopeFor(db, userId, opts.libraryId)
  if (!ids.length) return emptyPage
  for (const id of ids) await expireHolds(db, id)
  return listReservations(db, ids, { userId, filter: opts.filter, limit: opts.limit, offset: opts.offset })
}
