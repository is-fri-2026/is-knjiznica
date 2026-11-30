import { drizzle } from 'drizzle-orm/node-postgres'
import { relations } from '../db/relations'

// node-postgres keeps a pool in this long-running server process. On Neon,
// DATABASE_URL is the pooled (-pooler) connection string.
function createDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  // pg already treats sslmode=require as verify-full; say so explicitly to keep that behaviour in pg 9.
  const connectionString = url.replace(/([?&]sslmode=)require\b/, '$1verify-full')
  return drizzle({ connection: { connectionString }, relations })
}

export type Db = ReturnType<typeof createDb>
/** A transaction handle, for services that must run inside `db.transaction()`. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

let db: Db | undefined

/** Lazily created, shared connection pool. */
export function useDb(): Db {
  return (db ??= createDb())
}
