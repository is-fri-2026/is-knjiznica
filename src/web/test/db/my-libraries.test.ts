import { beforeAll, describe, expect, it } from 'vitest'
import type { AnyDb } from '../../server/services/common'
import { listMyGenres, listMyLoans, listMyReservations, searchMyCatalog } from '../../server/services/my-libraries'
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

describe('one catalogue over all my libraries (story 1)', () => {
  it('shows a member of two libraries the books of both, each tagged with its library', async () => {
    const { items } = await searchMyCatalog(db, t.users.eva.id, { ...page })
    const libraryIds = new Set(items.map(b => b.libraryId))
    expect(libraryIds).toEqual(new Set([t.libraries.dom.id, t.libraries.klub.id]))
    for (const b of items) expect(t.books.find(x => x.id === b.id)?.libraryId).toBe(b.libraryId)
  })

  it('never shows books of a library the caller is not a member of', async () => {
    const { items } = await searchMyCatalog(db, t.users.cene.id, { ...page })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every(b => b.libraryId === t.libraries.dom.id)).toBe(true)
  })

  it('narrows to one of my libraries', async () => {
    const { items } = await searchMyCatalog(db, t.users.eva.id, { ...page, libraryId: t.libraries.klub.id })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every(b => b.libraryId === t.libraries.klub.id)).toBe(true)
  })

  it('answers 404 for a library the caller is not a member of', async () => {
    expect(await status(searchMyCatalog(db, t.users.cene.id, { ...page, libraryId: t.libraries.klub.id }))).toBe(404)
    expect(await status(listMyLoans(db, t.users.cene.id, { ...page, filter: 'active', libraryId: t.libraries.klub.id }))).toBe(404)
  })

  it('keeps the catalogue readable for a blocked member', async () => {
    const { items } = await searchMyCatalog(db, t.users.dasa.id, { ...page })
    expect(items.length).toBeGreaterThan(0)
  })

  it('counts genres only over my libraries', async () => {
    const mine = await listMyGenres(db, t.users.cene.id)
    const both = await listMyGenres(db, t.users.eva.id)
    expect(mine.map(g => g.genre)).not.toContain('šah')
    expect(both.map(g => g.genre)).toContain('šah')
  })

  it('returns nothing for a user without libraries', async () => {
    const { items, total } = await searchMyCatalog(db, 999_999, { ...page })
    expect(items).toEqual([])
    expect(total).toBe(0)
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
