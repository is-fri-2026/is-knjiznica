import { and, asc, desc, eq, inArray, isNotNull, isNull, sql, type SQL } from 'drizzle-orm'
import type { BookDetailDto, BookSummaryDto, CopyDto, QueueEntryDto } from '#shared/types/dto'
import { hasRole } from '#shared/utils/roles'
import type { LibraryAccess } from '#shared/utils/abilities'
import { books, copies, libraries, loans, memberships, reservations, users } from '../db/schema'
import type { BookRow, CopyStatus } from '../db/schema'
import { conflict, notFound } from '../utils/problem'
import { type AnyDb, type LibraryScope, inLibraries, iso, isoOrNull } from './common'
import { releaseCopy, renewBlockedReason, reserveBlockedReason } from './circulation'

export interface BookSearch {
  q?: string
  genre?: string
  language?: string
  available?: boolean
  sort?: 'title' | 'newest' | 'relevance'
  limit: number
  offset: number
}

/** The outer book row inside correlated subqueries; Drizzle leaves columns unqualified in single-table selects. */
const BOOK_ID = sql.raw('"books"."id"')

/** Columns every book summary needs, computed per book with correlated subqueries. */
/** `userId` is null for a logged-out visitor: the `my…` columns then match nothing. */
function summaryColumns(userId: number | null) {
  return {
    id: books.id,
    isbn: books.isbn,
    title: books.title,
    authors: books.authors,
    genre: books.genre,
    language: books.language,
    publishedYear: books.publishedYear,
    coverUrl: books.coverUrl,
    libraryId: books.libraryId,
    libraryName: sql<string>`(select l.name from libraries l where l.id = ${books.libraryId})`,
    totalCopies: sql<number>`(select count(*)::int from copies c where c.book_id = ${BOOK_ID} and c.status in ('available','on_loan','on_hold'))`,
    availableCopies: sql<number>`(select count(*)::int from copies c where c.book_id = ${BOOK_ID} and c.status = 'available')`,
    queueLength: sql<number>`(select count(*)::int from reservations r where r.book_id = ${BOOK_ID} and r.status = 'waiting')`,
    myLoanDueAt: sql<Date | null>`(select l.due_at from loans l join copies c on c.id = l.copy_id where c.book_id = ${BOOK_ID} and l.user_id = ${userId} and l.returned_at is null order by l.due_at limit 1)`,
    myReservationId: sql<number | null>`(select r.id from reservations r where r.book_id = ${BOOK_ID} and r.user_id = ${userId} and r.status in ('waiting','ready') limit 1)`,
  }
}

type SummaryRow = {
  id: number
  isbn: string | null
  title: string
  authors: string
  genre: string | null
  language: string | null
  publishedYear: number | null
  coverUrl: string | null
  libraryId: number
  libraryName: string
  totalCopies: number
  availableCopies: number
  queueLength: number
  myLoanDueAt: Date | string | null
  myReservationId: number | null
}

/** Queue position (1-based among `waiting`) and state of the given reservations. */
async function reservationStates(db: AnyDb, ids: number[]) {
  const map = new Map<number, { status: 'waiting' | 'ready', position: number | null, readyUntil: string | null }>()
  if (ids.length === 0) return map
  const rows = await db.execute<{ id: number, status: 'waiting' | 'ready', ready_until: Date | string | null, position: number | null }>(sql`
    select r.id, r.status, r.ready_until,
      case when r.status = 'waiting' then (
        select count(*)::int from reservations q
        where q.book_id = r.book_id and q.status = 'waiting'
          and (q.created_at, q.id) <= (r.created_at, r.id)
      ) end as position
    from reservations r where r.id in (${sql.join(ids.map(id => sql`${id}`), sql`, `)})
  `)
  for (const r of rows.rows) {
    map.set(Number(r.id), { status: r.status, position: r.position === null ? null : Number(r.position), readyUntil: r.ready_until ? new Date(r.ready_until).toISOString() : null })
  }
  return map
}

async function toSummaries(db: AnyDb, rows: SummaryRow[]): Promise<BookSummaryDto[]> {
  const states = await reservationStates(db, rows.flatMap(r => (r.myReservationId ? [Number(r.myReservationId)] : [])))
  return rows.map(({ myReservationId, myLoanDueAt, ...r }) => ({
    ...r,
    totalCopies: Number(r.totalCopies),
    availableCopies: Number(r.availableCopies),
    queueLength: Number(r.queueLength),
    myLoanDueAt: myLoanDueAt ? new Date(myLoanDueAt).toISOString() : null,
    myReservation: myReservationId ? states.get(Number(myReservationId)) ?? null : null,
  }))
}

/** Normalises an ISBN typed with dashes or spaces. */
export const cleanIsbn = (isbn: string) => isbn.replace(/[\s-]/g, '').toUpperCase()

/**
 * Story 1: keyword search over title, authors, ISBN, genre and description, typo tolerant.
 * `scope` is one library, or the caller's libraries for the cross-library catalogue.
 * `userId` is null for a logged-out visitor.
 */
export async function searchBooks(db: AnyDb, scope: LibraryScope, userId: number | null, search: BookSearch) {
  const conditions: SQL[] = [inLibraries(books.libraryId, scope)]
  const q = search.q?.trim().toLowerCase()
  let relevance: SQL<number> | undefined

  if (q) {
    const like = `%${q.replace(/[\\%_]/g, m => `\\${m}`)}%`
    const isbn = cleanIsbn(q)
    conditions.push(sql`(
      lower(${books.title}) like ${like} or lower(${books.authors}) like ${like}
      or lower(coalesce(${books.genre}, '')) like ${like} or lower(coalesce(${books.description}, '')) like ${like}
      or ${books.isbn} = ${isbn}
      or word_similarity(${q}, lower(${books.title})) > 0.45 or word_similarity(${q}, lower(${books.authors})) > 0.5
    )`)
    relevance = sql<number>`greatest(word_similarity(${q}, lower(${books.title})), word_similarity(${q}, lower(${books.authors})) * 0.9)`
  }
  if (search.genre) conditions.push(eq(books.genre, search.genre))
  if (search.language) conditions.push(eq(books.language, search.language))
  if (search.available) conditions.push(sql`exists (select 1 from copies c where c.book_id = ${BOOK_ID} and c.status = 'available')`)

  const where = and(...conditions)
  const order = search.sort === 'newest'
    ? [desc(books.createdAt), asc(books.id)]
    : relevance && search.sort !== 'title'
      ? [desc(relevance), asc(books.title)]
      : [asc(sql`lower(${books.title})`)]

  const [rows, total] = await Promise.all([
    db.select(summaryColumns(userId)).from(books).where(where).orderBy(...order).limit(search.limit).offset(search.offset),
    db.$count(books, where),
  ])
  return { items: await toSummaries(db, rows as SummaryRow[]), total }
}

/** Distinct genres with counts, for the catalogue rows and filters. */
export async function listGenres(db: AnyDb, scope: LibraryScope) {
  const rows = await db.select({ genre: books.genre, count: sql<number>`count(*)::int` })
    .from(books).where(and(inLibraries(books.libraryId, scope), isNotNull(books.genre)))
    .groupBy(books.genre).orderBy(desc(sql`count(*)`), asc(books.genre))
  return rows.map(r => ({ genre: r.genre!, count: Number(r.count) }))
}

export async function getBookRow(db: AnyDb, libraryId: number, bookId: number): Promise<BookRow> {
  const [book] = await db.select().from(books).where(and(eq(books.id, bookId), eq(books.libraryId, libraryId))).limit(1)
  if (!book) throw notFound('Te knjige ni v katalogu.')
  return book
}

/**
 * Story 1 + 5: the book page, with copies, queue and what the caller may do.
 * A logged-out visitor (`userId` and `access` null) sees availability only: no names, no loans of their own.
 */
export async function getBookDetail(db: AnyDb, libraryId: number, bookId: number, userId: number | null, access: LibraryAccess | null): Promise<BookDetailDto> {
  const book = await getBookRow(db, libraryId, bookId)
  const isCurator = !!access && hasRole(access.role, 'curator') && access.status === 'active'
  const [summaryRow] = await db.select(summaryColumns(userId)).from(books).where(eq(books.id, bookId)).limit(1)
  const [summary] = await toSummaries(db, [summaryRow as SummaryRow])
  const now = new Date()

  const copyRows = await db.select({
    copy: copies,
    loanId: loans.id,
    loanUserId: loans.userId,
    loanUserName: users.name,
    dueAt: loans.dueAt,
  }).from(copies)
    .leftJoin(loans, and(eq(loans.copyId, copies.id), isNull(loans.returnedAt)))
    .leftJoin(users, eq(users.id, loans.userId))
    .where(eq(copies.bookId, bookId))
    .orderBy(asc(copies.label))

  const queueRows = await db.select({ r: reservations, userName: users.name }).from(reservations)
    .innerJoin(users, eq(users.id, reservations.userId))
    .where(and(eq(reservations.bookId, bookId), inArray(reservations.status, ['waiting', 'ready'])))
    .orderBy(desc(sql`${reservations.status} = 'ready'`), asc(reservations.createdAt), asc(reservations.id))

  const heldByCopy = new Map(queueRows.filter(q => q.r.status === 'ready' && q.r.copyId).map(q => [q.r.copyId!, q]))
  const copyDtos: CopyDto[] = copyRows.map(({ copy, loanId, loanUserId, loanUserName, dueAt }) => {
    const held = heldByCopy.get(copy.id)
    const ownLoan = userId !== null && loanUserId === userId
    return {
      id: copy.id,
      label: copy.label,
      status: copy.status,
      note: isCurator ? copy.note : null,
      addedAt: iso(copy.addedAt),
      loan: loanId && dueAt && (isCurator || ownLoan)
        ? { id: loanId, userId: loanUserId!, userName: loanUserName!, dueAt: iso(dueAt), overdue: dueAt < now }
        : null,
      heldFor: held && (isCurator || (userId !== null && held.r.userId === userId))
        ? { reservationId: held.r.id, userId: held.r.userId, userName: held.userName, readyUntil: iso(held.r.readyUntil!) }
        : null,
    }
  })

  let position = 0
  const queue: QueueEntryDto[] = queueRows.map(({ r, userName }) => {
    const isMe = r.userId === userId
    if (r.status === 'waiting') position++
    return {
      reservationId: r.id,
      position: r.status === 'waiting' ? position : 0,
      status: r.status,
      createdAt: iso(r.createdAt),
      readyUntil: isoOrNull(r.readyUntil),
      userId: isCurator || isMe ? r.userId : null,
      userName: isCurator || isMe ? userName : null,
      isMe,
    }
  })

  const myLoanRow = userId === null ? undefined : copyRows.find(c => c.loanUserId === userId && c.loanId)
  let myLoan: BookDetailDto['myLoan'] = null
  if (myLoanRow && access) {
    const [loan] = await db.select().from(loans).where(eq(loans.id, myLoanRow.loanId!)).limit(1)
    const [library] = await db.select().from(libraries).where(eq(libraries.id, libraryId)).limit(1)
    const reason = renewBlockedReason(loan!, library!, summary!.queueLength > 0, access.status !== 'active', now)
    myLoan = { id: loan!.id, copyLabel: myLoanRow.copy.label, dueAt: iso(loan!.dueAt), renewCount: loan!.renewCount, canRenew: !reason, renewBlockedReason: reason }
  }

  return {
    ...summary!,
    description: book.description,
    createdAt: iso(book.createdAt),
    copies: copyDtos.filter(c => isCurator || c.status !== 'withdrawn'),
    queue,
    reserveBlockedReason: userId === null || !access
      ? 'Za rezervacijo se prijavi.'
      : await reserveBlockedReason(db, libraryId, bookId, userId, access.status === 'active'),
    myLoan,
  }
}

export interface BookInput {
  isbn?: string | null
  title: string
  authors: string
  genre?: string | null
  language?: string | null
  publishedYear?: number | null
  description?: string | null
  coverUrl?: string | null
}

/** Story 2: add a book with its copies (labels). */
export async function createBook(db: AnyDb, libraryId: number, input: BookInput & { copyLabels: string[] }) {
  return db.transaction(async (tx) => {
    const { copyLabels, ...data } = input
    const [book] = await tx.insert(books).values({ ...data, isbn: data.isbn ? cleanIsbn(data.isbn) : null, libraryId }).returning()
    const labels = [...new Set(copyLabels.map(l => l.trim().toUpperCase()).filter(Boolean))]
    if (labels.length) await tx.insert(copies).values(labels.map(label => ({ bookId: book!.id, libraryId, label })))
    return book!
  })
}

export async function updateBook(db: AnyDb, libraryId: number, bookId: number, input: Partial<BookInput>) {
  await getBookRow(db, libraryId, bookId)
  const data = { ...input, ...(input.isbn !== undefined ? { isbn: input.isbn ? cleanIsbn(input.isbn) : null } : {}) }
  const [book] = await db.update(books).set(data).where(eq(books.id, bookId)).returning()
  return book!
}

/** Deletes a book; refused while any copy is out or the book has loan history. */
export async function deleteBook(db: AnyDb, libraryId: number, bookId: number) {
  await getBookRow(db, libraryId, bookId)
  const busy = await db.$count(copies, and(eq(copies.bookId, bookId), inArray(copies.status, ['on_loan', 'on_hold'])))
  if (busy > 0) throw conflict('Knjige ni mogoče izbrisati, dokler je kateri izvod izposojen ali na prevzemu.')
  const history = await db.$count(loans, sql`${loans.copyId} in (select id from copies where book_id = ${bookId})`)
  if (history > 0) throw conflict('Knjiga ima zgodovino izposoj; namesto brisanja umakni njene izvode.')
  await db.delete(books).where(eq(books.id, bookId))
}

export async function addCopy(db: AnyDb, libraryId: number, bookId: number, input: { label: string, note?: string | null }) {
  await getBookRow(db, libraryId, bookId)
  return db.transaction(async (tx) => {
    const [library] = await tx.select().from(libraries).where(eq(libraries.id, libraryId)).limit(1)
    const [copy] = await tx.insert(copies).values({ bookId, libraryId, label: input.label.trim().toUpperCase(), note: input.note ?? null }).returning()
    // A new copy goes straight to the first member waiting for the book (rule 5).
    await releaseCopy(tx, library!, copy!.id)
    return copy!
  })
}

async function getCopy(db: AnyDb, libraryId: number, copyId: number) {
  const [copy] = await db.select().from(copies).where(and(eq(copies.id, copyId), eq(copies.libraryId, libraryId))).limit(1)
  if (!copy) throw notFound('Tega izvoda ni.')
  return copy
}

/** Edit label/note, or mark a copy lost / withdrawn / found again (rule 7). */
export async function updateCopy(db: AnyDb, libraryId: number, copyId: number, input: { label?: string, note?: string | null, status?: Extract<CopyStatus, 'available' | 'lost' | 'withdrawn'> }) {
  const copy = await getCopy(db, libraryId, copyId)
  return db.transaction(async (tx) => {
    const data: Partial<typeof copies.$inferInsert> = {}
    if (input.label !== undefined) data.label = input.label.trim().toUpperCase()
    if (input.note !== undefined) data.note = input.note
    if (input.status && input.status !== copy.status) {
      if (copy.status === 'on_loan' || copy.status === 'on_hold') throw conflict('Izvod je izposojen ali na prevzemu; stanje se spremeni ob vračilu.')
      if (input.status !== 'available') data.status = input.status
    }
    if (Object.keys(data).length) await tx.update(copies).set(data).where(eq(copies.id, copyId))
    if (input.status === 'available' && copy.status !== 'available') {
      const [library] = await tx.select().from(libraries).where(eq(libraries.id, libraryId)).limit(1)
      await releaseCopy(tx, library!, copyId)
    }
    const [updated] = await tx.select().from(copies).where(eq(copies.id, copyId))
    return updated!
  })
}

/** Deletes a copy with no history; others must be withdrawn (rule 7). */
export async function deleteCopy(db: AnyDb, libraryId: number, copyId: number) {
  const copy = await getCopy(db, libraryId, copyId)
  if (copy.status === 'on_loan' || copy.status === 'on_hold') throw conflict('Izvod je izposojen ali na prevzemu.')
  const history = await db.$count(loans, eq(loans.copyId, copyId)) + await db.$count(reservations, eq(reservations.copyId, copyId))
  if (history > 0) throw conflict('Izvod ima zgodovino izposoj; namesto brisanja ga umakni.')
  await db.delete(copies).where(eq(copies.id, copyId))
}

/** Is the user an active member? Used to filter borrowers for the desk. */
export async function isActiveMember(db: AnyDb, libraryId: number, userId: number) {
  return (await db.$count(memberships, and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId), eq(memberships.status, 'active')))) > 0
}
