import { and, asc, eq, inArray, isNull, lt, sql } from 'drizzle-orm'
import { books, copies, libraries, loans, memberships, reservations, users } from '../db/schema'
import type { LibraryRow, LoanRow } from '../db/schema'
import { badRequest, conflict, notFound } from '../utils/problem'
import { type AnyDb, addDays } from './common'

/**
 * Loans, returns, renewals and the reservation queue (docs/data-model.md, rules 1–6).
 * Every function checks the rules first and throws a 409 with a Slovenian reason;
 * the database triggers are only the safety net. Authorization (role and ownership)
 * is done by the route handler before calling in here.
 */

async function getLibrary(db: AnyDb, libraryId: number): Promise<LibraryRow> {
  const [library] = await db.select().from(libraries).where(eq(libraries.id, libraryId)).limit(1)
  if (!library) throw notFound('Te knjižnice ni.')
  return library
}

/**
 * A copy that has just become free (returned, hold expired or cancelled, newly added,
 * found again): hold it for the first member waiting for its book (rule 5), or put
 * it back on the shelf. Returns who it is now held for.
 */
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
    const library = await getLibrary(tx, libraryId)
    const expired = await tx.update(reservations)
      .set({ status: 'expired', closedAt: now })
      .where(and(inArray(reservations.id, due.map(r => r.id)), eq(reservations.status, 'ready')))
      .returning({ copyId: reservations.copyId })
    for (const r of expired) if (r.copyId) await releaseCopy(tx, library, r.copyId, now)
  })
  return due.length
}

/** Why a member cannot borrow right now (rule 1), or null. */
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

/** Why a loan cannot be renewed (rule 3), or null. */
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

/** Rule 1 + 2 + 5: a curator lends a copy to a member. */
export async function checkOut(db: AnyDb, curatorId: number, libraryId: number, input: CheckOutInput, now = new Date()) {
  await expireHolds(db, libraryId, now)
  return db.transaction(async (tx) => {
    const library = await getLibrary(tx, libraryId)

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

/** Rule 5: a curator takes a copy back; it goes to the queue or the shelf. */
export async function checkIn(db: AnyDb, curatorId: number, libraryId: number, loanId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const library = await getLibrary(tx, libraryId)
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

/** Finds an active loan by its copy label (for the check-in desk). */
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

/** Rule 2 + 3: move the due date by `loanDays`. */
export async function renew(db: AnyDb, libraryId: number, loanId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const library = await getLibrary(tx, libraryId)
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

/** Why the member cannot join the book's queue (rule 4), or null. */
export async function reserveBlockedReason(db: AnyDb, libraryId: number, bookId: number, userId: number, memberActive: boolean) {
  if (!memberActive) return 'Blokirani člani ne morejo rezervirati.'
  const lendable = await db.$count(copies, and(eq(copies.bookId, bookId), inArray(copies.status, ['available', 'on_loan', 'on_hold'])))
  if (lendable === 0) return 'Knjiga trenutno nima izvoda za izposojo.'
  const available = await db.$count(copies, and(eq(copies.bookId, bookId), eq(copies.status, 'available')))
  if (available > 0) return 'Izvod je na polici; vzemi ga in ga daj skrbniku v izposojo.'
  const [hasLoan] = await db.select({ id: loans.id }).from(loans).innerJoin(copies, eq(copies.id, loans.copyId))
    .where(and(eq(copies.bookId, bookId), eq(loans.userId, userId), isNull(loans.returnedAt))).limit(1)
  if (hasLoan) return 'To knjigo imaš že izposojeno.'
  const open = await db.$count(reservations, and(eq(reservations.bookId, bookId), eq(reservations.userId, userId), inArray(reservations.status, ['waiting', 'ready'])))
  if (open > 0) return 'Za to knjigo si že v čakalni vrsti.'
  return null
}

/** Rule 4: join the queue for a book with no available copy. */
export async function reserve(db: AnyDb, userId: number, libraryId: number, bookId: number) {
  await expireHolds(db, libraryId)
  return db.transaction(async (tx) => {
    const [book] = await tx.select({ id: books.id }).from(books)
      .where(and(eq(books.id, bookId), eq(books.libraryId, libraryId))).for('update').limit(1)
    if (!book) throw notFound('Te knjige ni v katalogu.')
    const reason = await reserveBlockedReason(tx, libraryId, bookId, userId, true)
    if (reason) throw conflict(reason, 'urn:shelfie:problem:reserve-blocked')
    const [created] = await tx.insert(reservations).values({ libraryId, bookId, userId }).returning()
    return created!
  })
}

export async function getReservation(db: AnyDb, libraryId: number, reservationId: number) {
  const [r] = await db.select().from(reservations)
    .where(and(eq(reservations.id, reservationId), eq(reservations.libraryId, libraryId))).limit(1)
  if (!r) throw notFound('Te rezervacije ni.')
  return r
}

/** Leave the queue; a held copy goes to the next member. */
export async function cancelReservation(db: AnyDb, libraryId: number, reservationId: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const library = await getLibrary(tx, libraryId)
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
