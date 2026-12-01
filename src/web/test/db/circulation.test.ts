import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { copies, loans, reservations } from '../../server/db/schema'
import { createBook, getBookDetail, searchBooks } from '../../server/services/catalog'
import { cancelReservation, checkIn, checkOut, expireHolds, renew, reserve } from '../../server/services/circulation'
import type { AnyDb } from '../../server/services/common'
import { listLoans } from '../../server/services/lending'
import { createSeededTestDb } from './setup'

type Seeded = Awaited<ReturnType<typeof createSeededTestDb>>
let t: Seeded
let db: AnyDb

beforeAll(async () => {
  t = await createSeededTestDb()
  db = t.db as unknown as AnyDb
}, 60_000)

async function refusal(promise: Promise<unknown>) {
  try {
    await promise
  }
  catch (e) {
    const err = e as { statusCode?: number, data?: { detail?: string } }
    return { status: err.statusCode, detail: err.data?.detail ?? '' }
  }
  throw new Error('expected the call to be refused')
}

describe('catalogue search (story 1)', () => {
  it('finds "Introduction to Algorithms" for "algoritmi" with 1 of 3 available', async () => {
    const { items } = await searchBooks(db, t.libraries.dom.id, t.users.cene.id, { q: 'algoritmi', limit: 20, offset: 0 })
    expect(items.map(b => b.title)).toContain('Introduction to Algorithms')
    const clrs = items.find(b => b.title === 'Introduction to Algorithms')!
    expect(clrs.totalCopies).toBe(3)
    expect(clrs.availableCopies).toBe(1)
  })

  it('finds by ISBN typed with dashes', async () => {
    const { items } = await searchBooks(db, t.libraries.dom.id, t.users.cene.id, { q: '978-0-596-51774-8', limit: 20, offset: 0 })
    expect(items.map(b => b.title)).toEqual(['JavaScript: The Good Parts'])
  })

  it('only searches the given library', async () => {
    const { items } = await searchBooks(db, t.libraries.klub.id, t.users.eva.id, { q: 'alamut', limit: 20, offset: 0 })
    expect(items).toEqual([])
  })
})

describe('check-out rules (story 3)', () => {
  it('refuses a member with an overdue loan', async () => {
    const r = await refusal(checkOut(db, t.users.bojan.id, t.libraries.dom.id, { copyLabel: 'D-003', userId: t.users.eva.id }))
    expect(r.status).toBe(409)
    expect(r.detail).toMatch(/zamud/)
  })

  it('refuses a blocked member', async () => {
    const r = await refusal(checkOut(db, t.users.bojan.id, t.libraries.dom.id, { copyLabel: 'D-003', userId: t.users.dasa.id }))
    expect(r.detail).toMatch(/blokiran/)
  })

  it('refuses a copy held for someone else', async () => {
    const r = await refusal(checkOut(db, t.users.bojan.id, t.libraries.dom.id, { copyLabel: 'D-030', userId: t.users.ana.id }))
    expect(r.detail).toMatch(/pridržan/)
  })

  it('lends an available copy with due date = now + loanDays (label is case-insensitive)', async () => {
    const now = new Date()
    const loan = await checkOut(db, t.users.bojan.id, t.libraries.dom.id, { copyLabel: 'd-003', userId: t.users.ana.id }, now)
    expect(loan.dueAt.getTime() - now.getTime()).toBe(21 * 24 * 60 * 60 * 1000)
    const [copy] = await t.db.select().from(copies).where(eq(copies.label, 'D-003'))
    expect(copy!.status).toBe('on_loan')
  })

  it('lets the member a copy is held for borrow it and fulfils the reservation', async () => {
    await checkOut(db, t.users.bojan.id, t.libraries.dom.id, { copyLabel: 'D-030', userId: t.users.cene.id })
    const [r] = await t.db.select().from(reservations).where(eq(reservations.copyId, t.copies['D-030']!.id))
    expect(r!.status).toBe('fulfilled')
  })

  it('refuses a member at the loan limit', async () => {
    const r = await refusal(checkOut(db, t.users.bojan.id, t.libraries.dom.id, { copyLabel: 'D-040', userId: t.users.cene.id }))
    expect(r.detail).toMatch(/3 od 3/)
  })
})

describe('renewals (story 6)', () => {
  it('refuses while someone waits for the book', async () => {
    const [loan] = await t.db.select().from(loans).where(eq(loans.copyId, t.copies['D-010']!.id))
    const r = await refusal(renew(db, t.libraries.dom.id, loan!.id))
    expect(r.detail).toMatch(/čaka/)
  })

  it('moves the due date by loanDays and counts the renewal', async () => {
    const [loan] = await t.db.select().from(loans).where(eq(loans.copyId, t.copies['D-001']!.id))
    const renewed = await renew(db, t.libraries.dom.id, loan!.id)
    expect(renewed.renewCount).toBe(1)
    expect(renewed.dueAt.getTime() - loan!.dueAt.getTime()).toBe(21 * 24 * 60 * 60 * 1000)
  })
})

describe('returns and the queue (stories 3 + 5)', () => {
  it('holds a returned copy for the first member waiting', async () => {
    const [loan] = await t.db.select().from(loans).where(eq(loans.copyId, t.copies['D-010']!.id))
    const { heldFor } = await checkIn(db, t.users.bojan.id, t.libraries.dom.id, loan!.id)
    expect(heldFor?.userId).toBe(t.users.eva.id)
    const [copy] = await t.db.select().from(copies).where(eq(copies.id, t.copies['D-010']!.id))
    expect(copy!.status).toBe('on_hold')
  })

  it('reserves an available copy for immediate pickup and shows the copy and deadline to the member', async () => {
    const library = t.libraries.dom
    const copy = t.copies['D-020']!
    const bookId = copy.bookId
    const userId = t.users.ana.id
    const access = { role: 'member', status: 'active' } as const
    const now = new Date()
    expect(await getBookDetail(db, library.id, bookId, userId, access)).toMatchObject({
      availableCopies: 1,
      reserveBlockedReason: null,
    })

    const ready = await reserve(db, userId, library.id, bookId, now)
    expect(ready).toMatchObject({ status: 'ready', copyId: copy.id, readyAt: now })
    expect(ready.readyUntil!.getTime() - now.getTime()).toBe(library.holdDays * 86_400_000)
    const detail = await getBookDetail(db, library.id, bookId, userId, access)
    expect(detail.availableCopies).toBe(0)
    expect(detail.queue).toContainEqual(expect.objectContaining({ reservationId: ready.id, isMe: true, status: 'ready' }))
    expect(detail.copies).toContainEqual(expect.objectContaining({
      label: copy.label,
      status: 'on_hold',
      heldFor: expect.objectContaining({ reservationId: ready.id }),
    }))
    expect((await refusal(reserve(db, userId, library.id, bookId))).detail).toMatch(/že rezervirano/)

    const loan = await checkOut(db, t.users.bojan.id, library.id, { copyId: copy.id, userId })
    expect(loan.copyId).toBe(copy.id)
    const [fulfilled] = await t.db.select().from(reservations).where(eq(reservations.id, ready.id))
    expect(fulfilled?.status).toBe('fulfilled')
  })

  it('assigns the last copy once, then gives it to the waiting member after cancellation', async () => {
    const libraryId = t.libraries.dom.id
    const book = await createBook(db, libraryId, { title: 'Samoten izvod', authors: 'Test', copyLabels: ['TEST-01'] })
    const simultaneous = await Promise.all([
      reserve(db, t.users.ana.id, libraryId, book.id),
      reserve(db, t.users.cene.id, libraryId, book.id),
    ])
    const ready = simultaneous.find(r => r.status === 'ready')
    const waiting = simultaneous.find(r => r.status === 'waiting')
    expect(ready?.copyId).toBeTruthy()
    expect(waiting?.copyId).toBeNull()
    await cancelReservation(db, libraryId, ready!.id)
    const [promoted] = await t.db.select().from(reservations).where(eq(reservations.id, waiting!.id))
    expect(promoted).toMatchObject({ status: 'ready', copyId: ready!.copyId })
  })

  it('gives a free copy to the earlier member if the waitlist already exists', async () => {
    const libraryId = t.libraries.dom.id
    const book = await createBook(db, libraryId, { title: 'Vrstni red', authors: 'Test', copyLabels: ['TEST-02'] })
    const [existing] = await t.db.insert(reservations).values({
      libraryId,
      bookId: book.id,
      userId: t.users.ana.id,
      createdAt: new Date(Date.now() - 60_000),
    }).returning()
    const newcomer = await reserve(db, t.users.cene.id, libraryId, book.id)
    expect(newcomer.status).toBe('waiting')
    const [promoted] = await t.db.select().from(reservations).where(eq(reservations.id, existing!.id))
    expect(promoted?.status).toBe('ready')
  })

  it('refuses a reservation from a blocked member or for a book with no lendable copy', async () => {
    const libraryId = t.libraries.dom.id
    const book = await createBook(db, libraryId, { title: 'Brez izvoda', authors: 'Test', copyLabels: [] })
    expect((await refusal(reserve(db, t.users.dasa.id, libraryId, t.books[4]!.id))).detail).toMatch(/blokiran/i)
    expect((await refusal(reserve(db, t.users.ana.id, libraryId, book.id))).detail).toMatch(/nima izvoda/)
  })

  it('passes the copy on (or back to the shelf) when the holder cancels', async () => {
    const [ready] = await t.db.select().from(reservations).where(eq(reservations.copyId, t.copies['D-010']!.id))
    await cancelReservation(db, t.libraries.dom.id, ready!.id)
    const [copy] = await t.db.select().from(copies).where(eq(copies.id, t.copies['D-010']!.id))
    expect(copy!.status).toBe('available')
  })

  it('expires holds not picked up in time', async () => {
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
    await t.db.update(copies).set({ status: 'on_hold' }).where(eq(copies.id, t.copies['D-010']!.id))
    await t.db.insert(reservations).values({
      libraryId: t.libraries.dom.id, bookId: t.books[1]!.id, userId: t.users.ana.id, copyId: t.copies['D-010']!.id,
      status: 'ready', createdAt: new Date(past.getTime() - 1000), readyAt: new Date(past.getTime() - 500), readyUntil: past,
    })
    expect(await expireHolds(db, t.libraries.dom.id)).toBe(1)
    const [copy] = await t.db.select().from(copies).where(eq(copies.id, t.copies['D-010']!.id))
    expect(copy!.status).toBe('available')
  })
})

describe('my loans (story 4)', () => {
  it('lists only the member\'s own active loans, overdue ones flagged', async () => {
    const { items } = await listLoans(db, t.libraries.dom.id, { userId: t.users.eva.id, filter: 'active', limit: 20, offset: 0 })
    expect(items.every(l => l.user.id === t.users.eva.id)).toBe(true)
    expect(items.find(l => l.copyLabel === 'D-002')?.overdue).toBe(true)
  })
})
