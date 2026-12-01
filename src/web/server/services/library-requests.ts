import { and, asc, desc, eq, sql } from 'drizzle-orm'
import type { LibraryDirectoryEntryDto, LibraryRequestDto, LibraryRequestStatus } from '#shared/types/dto'
import { libraries, libraryRequests, membershipRequests, memberships, users } from '../db/schema'
import type { LibraryRequestRow } from '../db/schema'
import { conflict, notFound } from '../utils/problem'
import { type AnyDb, iso, isoOrNull } from './common'
import { createLibrary } from './libraries'

export interface LibraryRequestInput {
  name: string
  description?: string | null
  reason: string
  loanDays?: number
  maxLoans?: number
  maxRenewals?: number
  holdDays?: number
}

export async function isSiteAdmin(db: AnyDb, userId: number) {
  const [row] = await db.select({ isSiteAdmin: users.isSiteAdmin }).from(users).where(eq(users.id, userId)).limit(1)
  return row?.isSiteAdmin ?? false
}

function toDto(row: LibraryRequestRow, by: { id: number, name: string, email: string }): LibraryRequestDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    reason: row.reason,
    loanDays: row.loanDays,
    maxLoans: row.maxLoans,
    maxRenewals: row.maxRenewals,
    holdDays: row.holdDays,
    status: row.status,
    decisionNote: row.decisionNote,
    requestedBy: by,
    createdAt: iso(row.createdAt),
    reviewedAt: isoOrNull(row.reviewedAt),
    libraryId: row.libraryId,
  }
}

const requester = { id: users.id, name: users.name, email: users.email }

export async function submitLibraryRequest(db: AnyDb, userId: number, input: LibraryRequestInput): Promise<LibraryRequestDto> {
  const open = await db.$count(libraryRequests, and(eq(libraryRequests.userId, userId), eq(libraryRequests.status, 'pending')))
  if (open) throw conflict('En predlog za novo knjižnico že čaka na odobritev. Počakaj na odločitev ali ga umakni.')
  const [row] = await db.insert(libraryRequests).values({ ...input, userId }).returning()
  const [by] = await db.select(requester).from(users).where(eq(users.id, userId)).limit(1)
  return toDto(row!, by!)
}

export async function listLibraryRequests(db: AnyDb, opts: { userId?: number, status?: LibraryRequestStatus }): Promise<LibraryRequestDto[]> {
  const where = and(
    opts.userId !== undefined ? eq(libraryRequests.userId, opts.userId) : undefined,
    opts.status ? eq(libraryRequests.status, opts.status) : undefined,
  )
  const rows = await db.select({ r: libraryRequests, by: requester })
    .from(libraryRequests).innerJoin(users, eq(users.id, libraryRequests.userId))
    .where(where)
    .orderBy(sql`case ${libraryRequests.status} when 'pending' then 0 else 1 end`, opts.status === 'pending' ? asc(libraryRequests.createdAt) : desc(libraryRequests.createdAt))
  return rows.map(({ r, by }) => toDto(r, by))
}

export async function countPendingLibraryRequests(db: AnyDb) {
  return db.$count(libraryRequests, eq(libraryRequests.status, 'pending'))
}

export async function getLibraryRequest(db: AnyDb, id: number) {
  const [row] = await db.select().from(libraryRequests).where(eq(libraryRequests.id, id)).limit(1)
  if (!row) throw notFound('Tega predloga ni.')
  return row
}

async function pendingOrConflict(db: AnyDb, id: number) {
  const row = await getLibraryRequest(db, id)
  if (row.status !== 'pending') throw conflict(row.status === 'approved' ? 'Predlog je že odobren.' : 'Predlog je že zavrnjen.')
  return row
}

export async function approveLibraryRequest(db: AnyDb, id: number, reviewerId: number, note?: string | null) {
  return db.transaction(async (tx) => {
    const row = await pendingOrConflict(tx as AnyDb, id)
    const library = await createLibrary(tx as AnyDb, row.userId, {
      name: row.name,
      description: row.description,
      loanDays: row.loanDays,
      maxLoans: row.maxLoans,
      maxRenewals: row.maxRenewals,
      holdDays: row.holdDays,
    })
    await tx.update(libraryRequests)
      .set({ status: 'approved', libraryId: library.id, reviewedBy: reviewerId, reviewedAt: new Date(), decisionNote: note?.trim() || null })
      .where(eq(libraryRequests.id, id))
    return library
  })
}

export async function rejectLibraryRequest(db: AnyDb, id: number, reviewerId: number, note?: string | null) {
  await pendingOrConflict(db, id)
  await db.update(libraryRequests)
    .set({ status: 'rejected', reviewedBy: reviewerId, reviewedAt: new Date(), decisionNote: note?.trim() || null })
    .where(eq(libraryRequests.id, id))
}

export async function withdrawLibraryRequest(db: AnyDb, id: number, userId: number) {
  const row = await getLibraryRequest(db, id)
  if (row.userId !== userId) throw notFound('Tega predloga ni.')
  await pendingOrConflict(db, id)
  await db.delete(libraryRequests).where(eq(libraryRequests.id, id))
}

export async function listLibraryDirectory(db: AnyDb, userId: number | null): Promise<LibraryDirectoryEntryDto[]> {
  const rows = await db.select({
    library: libraries,
    bookCount: sql<number>`(select count(*)::int from books b where b.library_id = ${libraries.id})`,
    memberCount: sql<number>`(select count(*)::int from memberships x where x.library_id = ${libraries.id})`,
    role: memberships.role,
    status: memberships.status,
    requested: sql<boolean>`${membershipRequests.userId} is not null`,
  }).from(libraries)
    .leftJoin(memberships, and(eq(memberships.libraryId, libraries.id), eq(memberships.userId, userId ?? -1)))
    .leftJoin(membershipRequests, and(eq(membershipRequests.libraryId, libraries.id), eq(membershipRequests.userId, userId ?? -1)))
    .orderBy(asc(libraries.name), asc(libraries.id))
  return rows.map(({ library, bookCount, memberCount, role, status, requested }) => ({
    id: library.id,
    name: library.name,
    slug: library.slug,
    description: library.description,
    bookCount: Number(bookCount),
    memberCount: Number(memberCount),
    myMembership: role && status ? { role, status } : null,
    requested: Boolean(requested),
  }))
}
