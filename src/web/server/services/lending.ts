import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, sql, type SQL } from 'drizzle-orm'
import type { LoanDto, ReservationDto, ReservationStatus } from '#shared/types/dto'
import { books, copies, libraries, loans, memberships, reservations, users } from '../db/schema'
import { notFound } from '../utils/problem'
import { type AnyDb, type LibraryScope, daysOverdue, inLibraries, iso, isoOrNull } from './common'
import { renewBlockedReason } from './circulation'

export type LoanFilter = 'active' | 'overdue' | 'returned' | 'all'

/**
 * Story 4 + 7: loans of one member or of the whole library (curators).
 * `scope` may also be several libraries (a member's loans everywhere); each loan
 * is judged by the rules of its own library.
 */
export async function listLoans(db: AnyDb, scope: LibraryScope, opts: { userId?: number, loanId?: number, filter: LoanFilter, limit: number, offset: number }) {
  const now = new Date()
  const conditions: SQL[] = [inLibraries(loans.libraryId, scope)]
  if (opts.userId !== undefined) conditions.push(eq(loans.userId, opts.userId))
  if (opts.loanId !== undefined) conditions.push(eq(loans.id, opts.loanId))
  if (opts.filter === 'active') conditions.push(isNull(loans.returnedAt))
  if (opts.filter === 'overdue') conditions.push(isNull(loans.returnedAt), lt(loans.dueAt, now))
  if (opts.filter === 'returned') conditions.push(isNotNull(loans.returnedAt))
  const where = and(...conditions)

  const order = opts.filter === 'returned' ? [desc(loans.returnedAt)] : [asc(loans.dueAt)]
  const [rows, total, libraryRows] = await Promise.all([
    db.select({
      loan: loans,
      copyLabel: copies.label,
      book: { id: books.id, title: books.title, authors: books.authors, genre: books.genre },
      user: { id: users.id, name: users.name, email: users.email },
      memberStatus: memberships.status,
      waiting: sql<number>`(select count(*)::int from reservations r where r.book_id = ${books.id} and r.status = 'waiting')`,
    }).from(loans)
      .innerJoin(copies, eq(copies.id, loans.copyId))
      .innerJoin(books, eq(books.id, copies.bookId))
      .innerJoin(users, eq(users.id, loans.userId))
      .leftJoin(memberships, and(eq(memberships.userId, loans.userId), eq(memberships.libraryId, loans.libraryId)))
      .where(where).orderBy(...order, asc(loans.id)).limit(opts.limit).offset(opts.offset),
    db.$count(loans, where),
    db.select().from(libraries).where(inLibraries(libraries.id, scope)),
  ])
  if (!Array.isArray(scope) && !libraryRows.length) throw notFound('Te knjižnice ni.')
  const rules = new Map(libraryRows.map(l => [l.id, l]))

  const items: LoanDto[] = rows.map(({ loan, copyLabel, book, user, memberStatus, waiting }) => {
    const reason = renewBlockedReason(loan, rules.get(loan.libraryId)!, Number(waiting) > 0, memberStatus !== 'active', now)
    return {
      id: loan.id,
      libraryId: loan.libraryId,
      copyId: loan.copyId,
      copyLabel,
      book,
      user,
      checkedOutAt: iso(loan.checkedOutAt),
      dueAt: iso(loan.dueAt),
      returnedAt: isoOrNull(loan.returnedAt),
      renewCount: loan.renewCount,
      overdue: !loan.returnedAt && loan.dueAt < now,
      daysOverdue: loan.returnedAt ? 0 : daysOverdue(loan.dueAt, now),
      canRenew: !reason,
      renewBlockedReason: reason,
    }
  })
  return { items, total }
}

export async function getLoanDto(db: AnyDb, libraryId: number, loanId: number) {
  const { items } = await listLoans(db, libraryId, { loanId, filter: 'all', limit: 1, offset: 0 })
  if (!items[0]) throw notFound('Te izposoje ni.')
  return items[0]
}

export type ReservationFilter = 'open' | 'closed' | 'all'

/** Story 5: a member's reservations (with queue position) or all open ones (curators). */
export async function listReservations(db: AnyDb, scope: LibraryScope, opts: { userId?: number, filter: ReservationFilter, limit: number, offset: number }) {
  const conditions: SQL[] = [inLibraries(reservations.libraryId, scope)]
  if (opts.userId !== undefined) conditions.push(eq(reservations.userId, opts.userId))
  const open: ReservationStatus[] = ['waiting', 'ready']
  if (opts.filter === 'open') conditions.push(inArray(reservations.status, open))
  if (opts.filter === 'closed') conditions.push(inArray(reservations.status, ['fulfilled', 'cancelled', 'expired']))
  const where = and(...conditions)

  const [rows, total] = await Promise.all([
    db.select({
      r: reservations,
      book: { id: books.id, title: books.title, authors: books.authors, genre: books.genre },
      user: { id: users.id, name: users.name },
      copyLabel: copies.label,
      position: sql<number | null>`case when ${reservations.status} = 'waiting' then (
        select count(*)::int from reservations q where q.book_id = ${reservations.bookId} and q.status = 'waiting'
        and (q.created_at, q.id) <= (${reservations.createdAt}, ${reservations.id})) end`,
    }).from(reservations)
      .innerJoin(books, eq(books.id, reservations.bookId))
      .innerJoin(users, eq(users.id, reservations.userId))
      .leftJoin(copies, eq(copies.id, reservations.copyId))
      .where(where)
      .orderBy(desc(sql`${reservations.status} = 'ready'`), desc(sql`${reservations.status} = 'waiting'`), desc(sql`coalesce(${reservations.closedAt}, ${reservations.createdAt})`))
      .limit(opts.limit).offset(opts.offset),
    db.$count(reservations, where),
  ])

  const items: ReservationDto[] = rows.map(({ r, book, user, copyLabel, position }) => ({
    id: r.id,
    libraryId: r.libraryId,
    book,
    user,
    status: r.status,
    position: position === null ? null : Number(position),
    createdAt: iso(r.createdAt),
    readyAt: isoOrNull(r.readyAt),
    readyUntil: isoOrNull(r.readyUntil),
    closedAt: isoOrNull(r.closedAt),
    copyLabel: r.status === 'ready' || r.status === 'fulfilled' ? copyLabel : null,
  }))
  return { items, total }
}
