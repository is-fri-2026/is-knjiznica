import { and, asc, eq, inArray, isNull, lt, sql } from 'drizzle-orm'
import { books, copies, libraries, loans, memberships, reservations, users } from '../db/schema'
import type { LibraryRow, LoanRow } from '../db/schema'
import { badRequest, conflict, notFound } from '../utils/problem'
import { type AnyDb, addDays } from './common'

/** Serializes circulation writes in a library before they lock copies or reservations. */
export async function lockCirculationLibrary(tx: AnyDb, libraryId: number): Promise<LibraryRow> {
  const [library] = await tx.select().from(libraries).where(eq(libraries.id, libraryId)).for('no key update').limit(1)
  if (!library) throw notFound('Te knjižnice ni.')
  return library
}

export async function releaseCopy(tx: AnyDb, library: LibraryRow, copyId: number, now = new Date()) {
  const [copy] = await tx.select().from(copies).where(eq(copies.id, copyId)).for('update').limit(1)
  if (!copy) return null

  const [next] = await tx
    .select({ id: reservations.id, userId: reservations.userId, userName: users.name })
    .from(reservations)
    .innerJoin(users, eq(users.id, reservations.userId))
    .innerJoin(memberships, and(eq(memberships.userId, reservations.userId), eq(memberships.libraryId, reservations.libraryId)))
    .where(and(eq(reservations.bookId, copy.bookId), eq(reservations.status, 'waiting'), eq(memberships.status, 'active')))
    .orderBy(asc(reservations.createdAt), asc(reservations.id))
    .limit(1)
    .for('update', { of: reservations })

  if (!next) {
    await tx.update(copies).set({ status: 'available' }).where(eq(copies.id, copyId))
    return null
  }

  const readyUntil = addDays(now, library.holdDays)
  await tx.update(copies).set({ status: 'on_hold' }).where(eq(copies.id, copyId))
  await tx.update(reservations)
    .set({ status: 'ready', copyId, readyAt: now, readyUntil })
    .where(eq(reservations.id, next.id))
  return { reservationId: next.id, userId: next.userId, userName: next.userName, readyUntil }
}

/**
 * Rule 6: ready reservations not picked up by `readyUntil` expire and their copy
 * goes to the next member in the queue. Run lazily before reads and writes that
 * depend on copy status, so no scheduler is needed.
 */
export async function expireHolds(db: AnyDb, libraryId: number, now = new Date()) {
  const due = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(and(eq(reservations.libraryId, libraryId), eq(reservations.status, 'ready'), lt(reservations.readyUntil, now)))
    .limit(50)
  if (due.length === 0) return 0

  await db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)
    const expired = await tx.update(reservations)
      .set({ status: 'expired', closedAt: now })
      .where(and(inArray(reservations.id, due.map(r => r.id)), eq(reservations.status, 'ready')))
      .returning({ copyId: reservations.copyId })
    for (const r of expired) if (r.copyId) await releaseCopy(tx, library, r.copyId, now)
  })
  return due.length
}

export async function borrowBlockedReason(db: AnyDb, library: LibraryRow, userId: number, now = new Date()) {
  const [membership] = await db.select().from(memberships)
    .where(and(eq(memberships.userId, userId), eq(memberships.libraryId, library.id))).limit(1)
  if (!membership) return 'Ta oseba ni članica te knjižnice.'
  if (membership.status === 'blocked') return `Član je blokiran${membership.blockedReason ? `: ${membership.blockedReason}` : '.'}`

  const active = await db.select({ dueAt: loans.dueAt }).from(loans)
    .where(and(eq(loans.userId, userId), eq(loans.libraryId, library.id), isNull(loans.returnedAt)))
  if (active.some(l => l.dueAt < now)) return 'Član ima izposojo z zamudo; najprej mora vrniti zamujeno knjigo.'
  if (active.length >= library.maxLoans) return `Član ima že ${active.length} od ${library.maxLoans} dovoljenih izposoj.`
  return null
}

export function renewBlockedReason(
  loan: Pick<LoanRow, 'dueAt' | 'renewCount' | 'returnedAt'>,
  library: Pick<LibraryRow, 'maxRenewals'>,
  someoneWaiting: boolean,
  borrowerBlocked: boolean,
  now = new Date(),
): string | null {
  if (loan.returnedAt) return 'Izposoja je že zaključena.'
  if (borrowerBlocked) return 'Blokirani člani ne morejo podaljševati.'
  if (loan.dueAt < now) return 'Izposoje z zamudo ni mogoče podaljšati; knjigo vrni.'
  if (library.maxRenewals === 0) return 'Ta knjižnica ne dovoli podaljševanja.'
  if (loan.renewCount >= library.maxRenewals) return `Izposojo si podaljšal že ${loan.renewCount}-krat, več ni dovoljeno.`
  if (someoneWaiting) return 'Za to knjigo nekdo čaka, zato je ni mogoče podaljšati.'
  return null
}

export interface CheckOutInput {
  copyId?: number
  copyLabel?: string
  userId: number
}

export async function checkOut(db: AnyDb, curatorId: number, libraryId: number, input: CheckOutInput, now = new Date()) {
  await expireHolds(db, libraryId, now)
  return db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)

    const copyWhere = input.copyId !== undefined
      ? eq(copies.id, input.copyId)
      : eq(sql`upper(${copies.label})`, (input.copyLabel ?? '').trim().toUpperCase())
    const [copy] = await tx.select().from(copies)
      .where(and(copyWhere, eq(copies.libraryId, libraryId))).for('update').limit(1)
    if (!copy) throw notFound('Izvoda s to oznako v tej knjižnici ni.')

    const reason = await borrowBlockedReason(tx, library, input.userId, now)
    if (reason) throw conflict(reason, 'urn:shelfie:problem:borrow-blocked')

    let fulfilled: number | null = null
    if (copy.status === 'on_hold') {
      const [held] = await tx.select().from(reservations)
        .where(and(eq(reservations.copyId, copy.id), eq(reservations.status, 'ready'))).limit(1)
      if (!held || held.userId !== input.userId) throw conflict('Izvod je pridržan za drugega člana v čakalni vrsti.', 'urn:shelfie:problem:copy-held')
      fulfilled = held.id
    }
    else if (copy.status !== 'available') {
      const labels: Record<string, string> = { on_loan: 'je že izposojen', lost: 'je označen kot izgubljen', withdrawn: 'je umaknjen iz zbirke' }
      throw conflict(`Izvod ${copy.label} ${labels[copy.status] ?? 'ni na voljo'}.`, 'urn:shelfie:problem:copy-unavailable')
    }
    else {
      // Borrowing an available copy also settles the member's own waiting reservation for the book.
      const [own] = await tx.select({ id: reservations.id }).from(reservations)
        .where(and(eq(reservations.bookId, copy.bookId), eq(reservations.userId, input.userId), eq(reservations.status, 'waiting'))).limit(1)
      if (own) fulfilled = own.id
    }

    const [loan] = await tx.insert(loans).values({
      libraryId,
      copyId: copy.id,
      userId: input.userId,
      checkedOutBy: curatorId,
      checkedOutAt: now,
      dueAt: addDays(now, library.loanDays),
    }).returning()
    await tx.update(copies).set({ status: 'on_loan' }).where(eq(copies.id, copy.id))
    if (fulfilled) {
      await tx.update(reservations)
        .set({ status: 'fulfilled', closedAt: now, copyId: copy.id })
        .where(eq(reservations.id, fulfilled))
    }
    return loan!
  })
}

export async function checkIn(db: AnyDb, curatorId: number, libraryId: number, loanId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)
    const [loan] = await tx.select().from(loans)
      .where(and(eq(loans.id, loanId), eq(loans.libraryId, libraryId))).for('update').limit(1)
    if (!loan) throw notFound('Te izposoje ni.')
    if (loan.returnedAt) throw conflict('Ta izposoja je že vrnjena.')

    const [returned] = await tx.update(loans)
      .set({ returnedAt: now < loan.checkedOutAt ? loan.checkedOutAt : now, returnedTo: curatorId })
      .where(eq(loans.id, loan.id)).returning()
    const heldFor = await releaseCopy(tx, library, loan.copyId, now)
    return { loan: returned!, heldFor }
  })
}

export async function findActiveLoanByLabel(db: AnyDb, libraryId: number, label: string) {
  const [row] = await db.select({ id: loans.id }).from(loans)
    .innerJoin(copies, eq(copies.id, loans.copyId))
    .where(and(eq(loans.libraryId, libraryId), isNull(loans.returnedAt), eq(sql`upper(${copies.label})`, label.trim().toUpperCase())))
    .limit(1)
  if (!row) throw notFound(`Izvod ${label.trim().toUpperCase()} trenutno ni izposojen.`)
  return row.id
}

export async function getLoan(db: AnyDb, libraryId: number, loanId: number) {
  const [loan] = await db.select().from(loans).where(and(eq(loans.id, loanId), eq(loans.libraryId, libraryId))).limit(1)
  if (!loan) throw notFound('Te izposoje ni.')
  return loan
}

export async function renew(db: AnyDb, libraryId: number, loanId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)
    const [loan] = await tx.select({ loan: loans, bookId: copies.bookId }).from(loans)
      .innerJoin(copies, eq(copies.id, loans.copyId))
      .where(and(eq(loans.id, loanId), eq(loans.libraryId, libraryId))).for('update', { of: loans }).limit(1)
    if (!loan) throw notFound('Te izposoje ni.')

    const waiting = await tx.$count(reservations, and(eq(reservations.bookId, loan.bookId), eq(reservations.status, 'waiting')))
    const [m] = await tx.select({ status: memberships.status }).from(memberships)
      .where(and(eq(memberships.userId, loan.loan.userId), eq(memberships.libraryId, libraryId))).limit(1)
    const reason = renewBlockedReason(loan.loan, library, waiting > 0, m?.status !== 'active', now)
    if (reason) throw conflict(reason, 'urn:shelfie:problem:renew-blocked')

    const [renewed] = await tx.update(loans)
      .set({ dueAt: addDays(loan.loan.dueAt, library.loanDays), renewCount: loan.loan.renewCount + 1 })
      .where(eq(loans.id, loanId)).returning()
    return renewed!
  })
}

export async function reserveBlockedReason(db: AnyDb, libraryId: number, bookId: number, userId: number, memberActive: boolean) {
  if (!memberActive) return 'Blokirani člani ne morejo rezervirati.'
  const lendable = await db.$count(copies, and(eq(copies.libraryId, libraryId), eq(copies.bookId, bookId), inArray(copies.status, ['available', 'on_loan', 'on_hold'])))
  if (lendable === 0) return 'Knjiga trenutno nima izvoda za izposojo.'
  const [hasLoan] = await db.select({ id: loans.id }).from(loans).innerJoin(copies, eq(copies.id, loans.copyId))
    .where(and(eq(copies.bookId, bookId), eq(loans.userId, userId), isNull(loans.returnedAt))).limit(1)
  if (hasLoan) return 'To knjigo imaš že izposojeno.'
  const open = await db.$count(reservations, and(eq(reservations.bookId, bookId), eq(reservations.userId, userId), inArray(reservations.status, ['waiting', 'ready'])))
  if (open > 0) return 'To knjigo imaš že rezervirano.'
  return null
}

export async function reserve(db: AnyDb, userId: number, libraryId: number, bookId: number, now = new Date()) {
  await expireHolds(db, libraryId, now)
  return db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)
    const [book] = await tx.select({ id: books.id }).from(books)
      .where(and(eq(books.id, bookId), eq(books.libraryId, libraryId))).limit(1)
    if (!book) throw notFound('Te knjige ni v katalogu.')
    const [membership] = await tx.select({ status: memberships.status }).from(memberships)
      .where(and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId))).limit(1)
    if (!membership) throw conflict('Za rezervacijo moraš biti član te knjižnice.', 'urn:shelfie:problem:reserve-blocked')
    const reason = await reserveBlockedReason(tx, libraryId, bookId, userId, membership.status === 'active')
    if (reason) throw conflict(reason, 'urn:shelfie:problem:reserve-blocked')
    const [row] = await tx.insert(reservations).values({ libraryId, bookId, userId, createdAt: now }).returning()
    const created = row!
    const available = await tx.select({ id: copies.id }).from(copies)
      .where(and(eq(copies.bookId, bookId), eq(copies.status, 'available'))).orderBy(asc(copies.id))
    for (const copy of available) {
      const held = await releaseCopy(tx, library, copy.id, now)
      if (held?.reservationId === created.id) {
        return { ...created, status: 'ready' as const, copyId: copy.id, readyAt: now, readyUntil: held.readyUntil }
      }
    }
    return created
  })
}

export async function getReservation(db: AnyDb, libraryId: number, reservationId: number) {
  const [r] = await db.select().from(reservations)
    .where(and(eq(reservations.id, reservationId), eq(reservations.libraryId, libraryId))).limit(1)
  if (!r) throw notFound('Te rezervacije ni.')
  return r
}

export async function cancelReservation(db: AnyDb, libraryId: number, reservationId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)
    const [r] = await tx.select().from(reservations)
      .where(and(eq(reservations.id, reservationId), eq(reservations.libraryId, libraryId))).for('update').limit(1)
    if (!r) throw notFound('Te rezervacije ni.')
    if (r.status !== 'waiting' && r.status !== 'ready') throw conflict('Rezervacija je že zaključena.')
    await tx.update(reservations).set({ status: 'cancelled', closedAt: now }).where(eq(reservations.id, r.id))
    if (r.status === 'ready' && r.copyId) await releaseCopy(tx, library, r.copyId, now)
  })
}

export function assertLabel(label: string) {
  if (!label.trim()) throw badRequest('Oznaka izvoda je obvezna.', { label: ['Oznaka izvoda je obvezna.'] })
}
