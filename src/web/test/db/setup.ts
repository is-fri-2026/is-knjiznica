import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { relations } from '../../server/db/relations'
import { seedDemoData } from '../../server/db/seed-data'

const migrationsFolder = fileURLToPath(new URL('../../server/db/migrations', import.meta.url))

/**
 * A fresh in-process PostgreSQL (PGlite) with every migration applied: the same
 * SQL as production, no Docker needed. One per test file; it is cheap.
 */
export async function createTestDb() {
  const client = await PGlite.create({ extensions: { pg_trgm } })
  const db = drizzle({ client, relations })
  await migrate(db, { migrationsFolder })
  return db
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>

/** A test database filled with the demo data (password hashing is skipped). */
export async function createSeededTestDb() {
  const db = await createTestDb()
  const seeded = await seedDemoData(db, 'not-a-real-hash')
  return { db, ...seeded }
}

/** The PostgreSQL error behind a failed Drizzle query (Drizzle wraps it in `cause`). */
export async function pgError(promise: Promise<unknown>): Promise<{ code: string, constraint?: string, message: string }> {
  try {
    await promise
  }
  catch (error) {
    let e = error as { code?: string, cause?: unknown }
    while (e && typeof e.code !== 'string' && e.cause) e = e.cause as typeof e
    return e as { code: string, constraint?: string, message: string }
  }
  throw new Error('Expected the query to fail, but it succeeded')
}
