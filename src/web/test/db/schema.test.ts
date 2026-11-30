import { and, eq, sql } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { books, copies, libraries, loans, memberships, reservations, users } from '../../server/db/schema'
import { createSeededTestDb, pgError } from './setup'

type Seeded = Awaited<ReturnType<typeof createSeededTestDb>>
let t: Seeded

beforeAll(async () => {
  t = await createSeededTestDb()
}, 60_000)

const day = 24 * 60 * 60 * 1000

/** Runs `fn` in a transaction that is always rolled back, so tests don't affect each other. */
async function inRollback(fn: (tx: Parameters<Parameters<Seeded['db']['transaction']>[0]>[0]) => Promise<void>) {
  const rollback = new Error('rollback')
  await t.db.transaction(async (tx) => {
    await fn(tx)
    throw rollback
  }).catch((e) => {
    if (e !== rollback) throw e
  })
}

describe('demo data', () => {
  it('loads through the relational query API', async () => {
    const dom = await t.db.query.libraries.findFirst({
      where: { slug: 'dom-ivana-cankarja' },
      with: { memberships: { with: { user: true } }, books: { with: { copies: true } } },
    })
    expect(dom?.memberships).toHaveLength(5)
    expect(dom?.memberships.find(m => m.role === 'admin')?.user.email).toBe('ana@shelfie.test')
    const clrs = dom?.books.find(b => b.isbn === '9780262046305')
    expect(clrs?.copies.filter(c => c.status === 'available')).toHaveLength(1)
  })

  it('has one overdue loan', async () => {
    const overdue = await t.db.select().from(loans)
      .where(and(sql`${loans.returnedAt} is null`, sql`${loans.dueAt} < now()`))
    expect(overdue).toHaveLength(1)
    expect(overdue[0]!.userId).toBe(t.users.eva.id)
  })

  it('finds books by keyword and by substring', async () => {
    const fts = await t.db.select({ title: books.title }).from(books).where(
      sql`to_tsvector('simple', ${books.title} || ' ' || ${books.authors} || ' ' || coalesce(${books.genre}, '') || ' ' || coalesce(${books.description}, '')) @@ plainto_tsquery('simple', 'podatkovne baze')`)
    expect(fts.map(b => b.title)).toContain('Uvod v podatkovne baze')

    const trgm = await t.db.select({ title: books.title }).from(books).where(sql`lower(${books.title}) like '%algorithm%'`)
    expect(trgm.map(b => b.title)).toEqual(['Introduction to Algorithms'])
  })
})

describe('constraints', () => {
  it('stores e-mails lower-case and unique', async () => {
    expect((await pgError(t.db.insert(users).values({ email: 'Ana@Shelfie.test', name: 'X', passwordHash: 'x' }))).constraint).toBe('users_email_lower')
    expect((await pgError(t.db.insert(users).values({ email: 'ana@shelfie.test', name: 'X', passwordHash: 'x' }))).constraint).toBe('users_email_key')
  })

  it('rejects invalid library rules and slugs', async () => {
    expect((await pgError(t.db.insert(libraries).values({ name: 'X', slug: 'x', loanDays: 0 }))).constraint).toBe('libraries_loan_days_positive')
    expect((await pgError(t.db.insert(libraries).values({ name: 'X', slug: 'Not A Slug' }))).constraint).toBe('libraries_slug_format')
  })

  it('keeps ISBNs unique per library and well-formed', async () => {
    const dom = t.libraries.dom.id
    expect((await pgError(t.db.insert(books).values({ libraryId: dom, isbn: '9780262046305', title: 'Dup', authors: 'X' }))).constraint).toBe('books_library_isbn_unique')
    expect((await pgError(t.db.insert(books).values({ libraryId: dom, isbn: '978-0262046305', title: 'Dashes', authors: 'X' }))).constraint).toBe('books_isbn_format')
    // The same ISBN in another library is fine.
    await inRollback(async (tx) => {
      await tx.insert(books).values({ libraryId: t.libraries.klub.id, isbn: '9780262046305', title: 'CLRS', authors: 'X' })
    })
  })

  it('keeps copies in the library of their book', async () => {
    const clrs = t.books[0]!
    const err = await pgError(t.db.insert(copies).values({ bookId: clrs.id, libraryId: t.libraries.klub.id, label: 'X-1' }))
    expect(err.constraint).toBe('copies_book_fk')
  })

  it('keeps copy labels unique per library', async () => {
    const clrs = t.books[0]!
    expect((await pgError(t.db.insert(copies).values({ bookId: clrs.id, libraryId: clrs.libraryId, label: 'D-001' }))).constraint).toBe('copies_library_label_unique')
  })

  it('requires blockedAt exactly when blocked', async () => {
    const err = await pgError(t.db.update(memberships).set({ status: 'blocked' })
      .where(and(eq(memberships.userId, t.users.cene.id), eq(memberships.libraryId, t.libraries.dom.id))))
    expect(err.constraint).toBe('memberships_blocked_consistent')
  })

  it('allows only one active loan per copy', async () => {
    const copy = t.copies['D-001']!
    await inRollback(async (tx) => {
      // Bypass the check-out trigger's status check by making the copy available again.
      await tx.update(copies).set({ status: 'available' }).where(eq(copies.id, copy.id))
      const err = await pgError(tx.insert(loans).values({ libraryId: copy.libraryId, copyId: copy.id, userId: t.users.eva.id, dueAt: new Date(Date.now() + day) }))
      expect(err.constraint).toBe('loans_one_active_per_copy')
    })
  })

  it('allows one open reservation per member and book', async () => {
    const baze = t.books[1]!
    const err = await pgError(t.db.insert(reservations).values({ libraryId: baze.libraryId, bookId: baze.id, userId: t.users.eva.id }))
    expect(err.constraint).toBe('reservations_one_open_per_member')
  })

  it('requires a copy and deadline on ready reservations', async () => {
    const baze = t.books[1]!
    const err = await pgError(t.db.insert(reservations).values({ libraryId: baze.libraryId, bookId: baze.id, userId: t.users.bojan.id, status: 'ready' }))
    expect(err.constraint).toBe('reservations_ready_has_copy')
  })

  it('refuses to delete a copy with loan history', async () => {
    const copy = t.copies['D-020']! // available, one returned loan
    expect((await pgError(t.db.delete(copies).where(eq(copies.id, copy.id)))).constraint).toBe('loans_copy_fk')
  })
})

describe('rule triggers', () => {
  it('keeps at least one active admin per library', async () => {
    const whereAna = and(eq(memberships.userId, t.users.ana.id), eq(memberships.libraryId, t.libraries.dom.id))
    expect((await pgError(t.db.update(memberships).set({ role: 'member' }).where(whereAna))).constraint).toBe('library_has_admin')
    expect((await pgError(t.db.delete(memberships).where(whereAna))).constraint).toBe('library_has_admin')
    expect((await pgError(t.db.update(memberships).set({ status: 'blocked', blockedAt: new Date() }).where(whereAna))).constraint).toBe('library_has_admin')
  })

  it('lets admins hand over the role inside one transaction', async () => {
    await inRollback(async (tx) => {
      await tx.update(memberships).set({ role: 'member' })
        .where(and(eq(memberships.userId, t.users.ana.id), eq(memberships.libraryId, t.libraries.dom.id)))
      await tx.update(memberships).set({ role: 'admin' })
        .where(and(eq(memberships.userId, t.users.bojan.id), eq(memberships.libraryId, t.libraries.dom.id)))
      // Deferred trigger checks at COMMIT; force the check now.
      await tx.execute(sql`SET CONSTRAINTS ALL IMMEDIATE`)
    })
  })

  it('refuses a library without an admin', async () => {
    expect((await pgError(t.db.insert(libraries).values({ name: 'Orphan', slug: 'orphan' }))).constraint).toBe('library_has_admin')
  })

  it('creates a library together with its admin', async () => {
    await inRollback(async (tx) => {
      const [lib] = await tx.insert(libraries).values({ name: 'Nova', slug: 'nova' }).returning()
      await tx.insert(memberships).values({ userId: t.users.cene.id, libraryId: lib!.id, role: 'admin' })
      await tx.execute(sql`SET CONSTRAINTS ALL IMMEDIATE`)
    })
  })

  it('protects copies on loan or on hold', async () => {
    const onLoan = t.copies['D-001']!
    const onHold = t.copies['D-030']!
    expect((await pgError(t.db.delete(copies).where(eq(copies.id, onLoan.id)))).constraint).toBe('copy_in_circulation')
    expect((await pgError(t.db.update(copies).set({ status: 'withdrawn' }).where(eq(copies.id, onHold.id)))).constraint).toBe('copy_in_circulation')
  })

  it('allows withdrawing and deleting idle copies', async () => {
    await inRollback(async (tx) => {
      await tx.update(copies).set({ status: 'withdrawn' }).where(eq(copies.id, t.copies['D-020']!.id))
      await tx.delete(copies).where(eq(copies.id, t.copies['D-040']!.id))
    })
  })

  it('checks out only available copies to active members', async () => {
    const available = t.copies['D-003']!
    const onLoan = t.copies['D-001']!
    const due = new Date(Date.now() + 21 * day)

    const blocked = await pgError(t.db.insert(loans).values({ libraryId: available.libraryId, copyId: available.id, userId: t.users.dasa.id, dueAt: due }))
    expect(blocked.constraint).toBe('loan_borrower_active_member')

    const notMember = await pgError(t.db.insert(loans).values({ libraryId: t.copies['K-002']!.libraryId, copyId: t.copies['K-002']!.id, userId: t.users.cene.id, dueAt: due }))
    expect(notMember.constraint).toBe('loan_borrower_active_member')

    const unavailable = await pgError(t.db.insert(loans).values({ libraryId: onLoan.libraryId, copyId: onLoan.id, userId: t.users.eva.id, dueAt: due }))
    expect(unavailable.constraint).toBe('loan_copy_available')

    await inRollback(async (tx) => {
      await tx.insert(loans).values({ libraryId: available.libraryId, copyId: available.id, userId: t.users.eva.id, dueAt: due })
    })
  })

  it('lets only the reserving member pick up a held copy', async () => {
    const held = t.copies['D-030']! // held for Cene
    const due = new Date(Date.now() + 21 * day)
    const other = await pgError(t.db.insert(loans).values({ libraryId: held.libraryId, copyId: held.id, userId: t.users.eva.id, dueAt: due }))
    expect(other.constraint).toBe('loan_copy_available')
    await inRollback(async (tx) => {
      await tx.insert(loans).values({ libraryId: held.libraryId, copyId: held.id, userId: t.users.cene.id, dueAt: due })
    })
  })

  it('refuses reservations from blocked members and non-members', async () => {
    const clrs = t.books[0]!
    expect((await pgError(t.db.insert(reservations).values({ libraryId: clrs.libraryId, bookId: clrs.id, userId: t.users.dasa.id }))).constraint).toBe('reservation_member_active')
    const mySystem = t.books[5]!
    expect((await pgError(t.db.insert(reservations).values({ libraryId: mySystem.libraryId, bookId: mySystem.id, userId: t.users.cene.id }))).constraint).toBe('reservation_member_active')
  })

  it('deletes a whole library with its history', async () => {
    await inRollback(async (tx) => {
      await tx.delete(libraries).where(eq(libraries.id, t.libraries.dom.id))
      await tx.execute(sql`SET CONSTRAINTS ALL IMMEDIATE`)
      expect(await tx.$count(loans, eq(loans.libraryId, t.libraries.dom.id))).toBe(0)
      expect(await tx.$count(copies, eq(copies.libraryId, t.libraries.dom.id))).toBe(0)
    })
  })
})
