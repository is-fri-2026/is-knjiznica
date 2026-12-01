import { eq, inArray } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { books, copies } from '../../server/db/schema'
import { expandDemoCatalog } from '../../server/db/demo-shelf'
import { createSeededTestDb } from './setup'

describe('the demo catalogue', () => {
  it('seeds 90 books with varied genres and can expand the old catalogue once', async () => {
    const { db, books: seeded } = await createSeededTestDb()
    try {
      expect(seeded).toHaveLength(90)
      expect(new Set(seeded.map(book => book.genre)).size).toBeGreaterThanOrEqual(20)

      const original = seeded.slice(0, 20)
      await db.delete(books).where(inArray(books.id, seeded.slice(20).map(book => book.id)))
      const added = await expandDemoCatalog(db)
      expect(added).toHaveLength(70)
      expect(await expandDemoCatalog(db)).toEqual([])
      expect(await db.$count(books)).toBe(90)
      expect(await db.$count(copies, inArray(copies.bookId, added.map(book => book.id)))).toBe(70)
      for (const book of original) {
        expect(await db.$count(books, eq(books.id, book.id))).toBe(1)
      }
    }
    finally {
      await db.$client.close()
    }
  }, 60_000)
})
