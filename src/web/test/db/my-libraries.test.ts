import { beforeAll, describe, expect, it } from 'vitest'
import type { AnyDb } from '../../server/services/common'
import { listCatalogLibraries, listMyLoans, listMyReservations, listPublicGenres, searchCatalog } from '../../server/services/my-libraries'
import { getBookDetail } from '../../server/services/catalog'
import { listLibraryDirectory } from '../../server/services/library-requests'
import { createLibrary } from '../../server/services/libraries'
import { createSeededTestDb } from './setup'

type Seeded = Awaited<ReturnType<typeof createSeededTestDb>>
let t: Seeded
let db: AnyDb

beforeAll(async () => {
  t = await createSeededTestDb()
  db = t.db as unknown as AnyDb
}, 60_000)

const page = { limit: 100, offset: 0 }

async function status(promise: Promise<unknown>) {
  try {
    await promise
  }
  catch (e) {
    return (e as { statusCode?: number }).statusCode
  }
  return 200
}

describe('one open catalogue over every library (story 1)', () => {
  it('offers every library as a filter, even an empty one', async () => {
    const empty = await createLibrary(db, t.users.ana.id, {
      name: 'Čitalnica', slug: 'citalnica', loanDays: 21, maxLoans: 3, maxRenewals: 2, holdDays: 3,
    })
    const options = await listCatalogLibraries(db)
    expect(new Set(options.map(l => l.id))).toEqual(new Set([t.libraries.dom.id, t.libraries.klub.id, empty.id]))
    expect(await searchCatalog(db, null, { ...page, libraryId: empty.id })).toEqual({ items: [], total: 0 })
    expect(await listPublicGenres(db, empty.id)).toEqual([])
    expect(await listLibraryDirectory(db, null)).toContainEqual(expect.objectContaining({
      id: empty.id,
      bookCount: 0,
      myMembership: null,
      requested: false,
    }))
  })

  it('shows a member of two libraries the books of both, each tagged with its library', async () => {
    const { items } = await searchCatalog(db, t.users.eva.id, { ...page })
    const libraryIds = new Set(items.map(b => b.libraryId))
    expect(libraryIds).toEqual(new Set([t.libraries.dom.id, t.libraries.klub.id]))
    for (const b of items) expect(t.books.find(x => x.id === b.id)?.libraryId).toBe(b.libraryId)
  })

  it('also shows the books of libraries the caller is not a member of', async () => {
    const { items, total } = await searchCatalog(db, t.users.cene.id, { ...page })
    expect(total).toBe(t.books.length)
    expect(items.some(b => b.libraryId === t.libraries.klub.id)).toBe(true)
  })

  it('narrows to any library, member or not, and answers 404 for a missing one', async () => {
    const { items } = await searchCatalog(db, t.users.cene.id, { ...page, libraryId: t.libraries.klub.id })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every(b => b.libraryId === t.libraries.klub.id)).toBe(true)
    expect(await status(searchCatalog(db, t.users.cene.id, { ...page, libraryId: 999_999 }))).toBe(404)
  })

  it('keeps loans private: 404 for the loans of a library the caller is not a member of', async () => {
    expect(await status(listMyLoans(db, t.users.cene.id, { ...page, filter: 'active', libraryId: t.libraries.klub.id }))).toBe(404)
  })

  it('keeps the catalogue readable for a blocked member', async () => {
    const { items } = await searchCatalog(db, t.users.dasa.id, { ...page })
    expect(items.length).toBeGreaterThan(0)
  })

  it('shows a user without libraries the whole catalogue, with nothing of their own', async () => {
    const { items, total } = await searchCatalog(db, 999_999, { ...page })
    expect(total).toBe(t.books.length)
    expect(items.every(b => b.myLoanDueAt === null && b.myReservation === null)).toBe(true)
  })
})

describe('my loans over all my libraries (story 4)', () => {
  it('lists only my own active loans, from every library', async () => {
    const { items } = await listMyLoans(db, t.users.eva.id, { ...page, filter: 'active' })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every(l => l.user.id === t.users.eva.id && l.returnedAt === null)).toBe(true)
    expect(new Set(items.map(l => l.libraryId))).toEqual(new Set([t.libraries.dom.id, t.libraries.klub.id]))
  })

  it('judges renewal by the rules of each loan\'s own library', async () => {
    const { items } = await listMyLoans(db, t.users.eva.id, { ...page, filter: 'active' })
    for (const l of items) {
      if (l.overdue) expect(l.canRenew).toBe(false)
      else expect(l.canRenew).toBe(l.renewBlockedReason === null)
    }
  })

  it('lists only my own reservations, with queue positions', async () => {
    const { items } = await listMyReservations(db, t.users.eva.id, { ...page, filter: 'open' })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every(r => r.user.id === t.users.eva.id)).toBe(true)
    expect(items.filter(r => r.status === 'waiting').every(r => (r.position ?? 0) >= 1)).toBe(true)
  })
})

describe('the public catalogue for a logged-out visitor (story 1)', () => {
  it('shows the books of every library, each with its library name', async () => {
    const { items, total } = await searchCatalog(db, null, { ...page })
    expect(total).toBe(t.books.length)
    expect(new Set(items.map(b => b.libraryId))).toEqual(new Set(Object.values(t.libraries).map(l => l.id)))
    for (const b of items) expect(b.libraryName).toBe(Object.values(t.libraries).find(l => l.id === b.libraryId)?.name)
  })

  it('carries nobody\'s loans or reservations', async () => {
    const { items } = await searchCatalog(db, null, { ...page })
    expect(items.every(b => b.myLoanDueAt === null && b.myReservation === null)).toBe(true)
  })

  it('narrows to any existing library and answers 404 for a missing one', async () => {
    const { items } = await searchCatalog(db, null, { ...page, libraryId: t.libraries.klub.id })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every(b => b.libraryId === t.libraries.klub.id)).toBe(true)
    expect(await status(searchCatalog(db, null, { ...page, libraryId: 999_999 }))).toBe(404)
    expect(await status(listPublicGenres(db, 999_999))).toBe(404)
  })

  it('counts genres over every library', async () => {
    const all = await listPublicGenres(db)
    const total = all.reduce((n, g) => n + g.count, 0)
    expect(total).toBe(t.books.filter(b => b.genre).length)
  })

  it('shows a book page without anyone\'s name and with reserving left to a login', async () => {
    const { items } = await searchCatalog(db, null, { ...page })
    const busy = items.filter(b => b.queueLength > 0 || b.availableCopies < b.totalCopies)
    expect(busy.length).toBeGreaterThan(0)
    for (const b of busy) {
      const detail = await getBookDetail(db, b.libraryId, b.id, null, null)
      expect(detail.myLoan).toBeNull()
      expect(detail.reserveBlockedReason).toBe('Za rezervacijo se prijavi.')
      expect(detail.membership).toBeNull()
      expect(detail.copies.every(c => c.loan === null && c.heldFor === null && c.note === null && c.status !== 'withdrawn')).toBe(true)
      expect(detail.queue.every(q => q.userId === null && q.userName === null && !q.isMe)).toBe(true)
    }
  })

  it('answers 404 for a book that is not in the given library', async () => {
    const book = t.books.find(b => b.libraryId === t.libraries.dom.id)!
    expect(await status(getBookDetail(db, t.libraries.klub.id, book.id, null, null))).toBe(404)
  })
})
