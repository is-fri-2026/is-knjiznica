import { eq, inArray, type Column } from 'drizzle-orm'
import type { PgAsyncDatabase } from 'drizzle-orm/pg-core'
import type { relations } from '../db/relations'

/** One library, or several (the caller's libraries, for the cross-library views). */
export type LibraryScope = number | number[]

/** `column = id` for one library, `column in (ids)` for several. */
export const inLibraries = (column: Column, scope: LibraryScope) =>
  Array.isArray(scope) ? inArray(column, scope) : eq(column, scope)

/**
 * Any Drizzle PostgreSQL database or transaction with our relations: node-postgres
 * in the app, PGlite in tests. Services take it as their first argument so they
 * can be tested without Nitro.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyDb = PgAsyncDatabase<any, typeof relations>

export const DAY_MS = 24 * 60 * 60 * 1000

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS)

/** Calendar days a loan is overdue (0 when it is not, at least 1 once the due moment has passed). */
export function daysOverdue(dueAt: Date, now = new Date()) {
  if (now <= dueAt) return 0
  const start = new Date(dueAt)
  start.setHours(0, 0, 0, 0)
  const end = new Date(now)
  end.setHours(0, 0, 0, 0)
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / DAY_MS))
}

export const iso = (d: Date) => d.toISOString()
export const isoOrNull = (d: Date | null | undefined) => (d ? d.toISOString() : null)
