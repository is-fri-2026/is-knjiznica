import { sql } from 'drizzle-orm'
import type { PgAsyncDatabase } from 'drizzle-orm/pg-core'
import { books, copies, libraries, loans, memberships, reservations, users } from './schema'

/** Any Drizzle PostgreSQL database or transaction (node-postgres in the app, PGlite in tests). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPgDb = PgAsyncDatabase<any, any>

export const DEMO_PASSWORD = 'shelfie-demo'

const day = 24 * 60 * 60 * 1000
const daysFromNow = (n: number) => new Date(Date.now() + n * day)

/**
 * Demo data that exercises every role and state: two libraries, an admin,
 * a curator, members (one blocked, one in both libraries), available / on loan /
 * on hold / lost copies, an overdue loan, and a reservation queue.
 * Every user's password is DEMO_PASSWORD; pass its hash in `passwordHash`.
 */
export async function seedDemoData(db: AnyPgDb, passwordHash: string) {
  return db.transaction(async (tx) => {
    const [ana, bojan, cene, dasa, eva] = await tx.insert(users).values([
      { email: 'ana@shelfie.test', name: 'Ana Admin', passwordHash },
      { email: 'bojan@shelfie.test', name: 'Bojan Skrbnik', passwordHash },
      { email: 'cene@shelfie.test', name: 'Cene Član', passwordHash },
      { email: 'dasa@shelfie.test', name: 'Daša Blokirana', passwordHash },
      { email: 'eva@shelfie.test', name: 'Eva Dvojna', passwordHash },
    ]).returning()

    const [dom, klub] = await tx.insert(libraries).values([
      { name: 'Knjižnica Doma Ivana Cankarja', slug: 'dom-ivana-cankarja', description: 'Polica v skupnem prostoru, 2. nadstropje.', loanDays: 21, maxLoans: 3, maxRenewals: 2, holdDays: 3 },
      { name: 'Šahovski klub Trdnjava', slug: 'sk-trdnjava', description: 'Šahovska literatura za člane kluba.', loanDays: 14, maxLoans: 2, maxRenewals: 1, holdDays: 2 },
    ]).returning()

    await tx.insert(memberships).values([
      { userId: ana!.id, libraryId: dom!.id, role: 'admin' },
      { userId: bojan!.id, libraryId: dom!.id, role: 'curator' },
      { userId: cene!.id, libraryId: dom!.id, role: 'member' },
      { userId: dasa!.id, libraryId: dom!.id, role: 'member', status: 'blocked', blockedAt: daysFromNow(-2), blockedReason: 'Knjiga vrnjena poškodovana.' },
      { userId: eva!.id, libraryId: dom!.id, role: 'member' },
      { userId: eva!.id, libraryId: klub!.id, role: 'admin' },
    ])

    const bookRows = await tx.insert(books).values([
      { libraryId: dom!.id, isbn: '9780262046305', title: 'Introduction to Algorithms', authors: 'Cormen, Leiserson, Rivest, Stein', genre: 'računalništvo', language: 'en', publishedYear: 2022, description: 'Obsežen učbenik algoritmov in podatkovnih struktur.' },
      { libraryId: dom!.id, isbn: '9789612540319', title: 'Uvod v podatkovne baze', authors: 'Mahnič', genre: 'računalništvo', language: 'sl', publishedYear: 2015, description: 'Relacijski model, SQL in načrtovanje podatkovnih baz za začetnike.' },
      { libraryId: dom!.id, isbn: '9780596517748', title: 'JavaScript: The Good Parts', authors: 'Crockford', genre: 'računalništvo', language: 'en', publishedYear: 2008 },
      { libraryId: dom!.id, isbn: '9789610150367', title: 'Alamut', authors: 'Bartol', genre: 'roman', language: 'sl', publishedYear: 1938, description: 'Zgodovinski roman o trdnjavi Alamut in Hasanu ibn Sabahu.' },
      { libraryId: dom!.id, isbn: null, title: 'Zapiski predavanj: Diskretne strukture', authors: 'Študentski svet', genre: 'matematika', language: 'sl', description: 'Skripta brez ISBN, darovana s strani starejših letnikov.' },
      { libraryId: klub!.id, isbn: '9781857442106', title: 'My System', authors: 'Nimzowitsch', genre: 'šah', language: 'en', publishedYear: 1925 },
      { libraryId: klub!.id, isbn: '9781936490356', title: 'Logical Chess: Move by Move', authors: 'Chernev', genre: 'šah', language: 'en', publishedYear: 1957 },
    ]).returning()
    const [clrs, baze, jsGood, alamut, skripta, mySystem, logical] = bookRows

    const copyRows = await tx.insert(copies).values([
      { bookId: clrs!.id, libraryId: dom!.id, label: 'D-001' },
      { bookId: clrs!.id, libraryId: dom!.id, label: 'D-002' },
      { bookId: clrs!.id, libraryId: dom!.id, label: 'D-003' },
      { bookId: baze!.id, libraryId: dom!.id, label: 'D-010' },
      { bookId: jsGood!.id, libraryId: dom!.id, label: 'D-020' },
      { bookId: alamut!.id, libraryId: dom!.id, label: 'D-030' },
      { bookId: alamut!.id, libraryId: dom!.id, label: 'D-031', status: 'lost', note: 'Ni bila vrnjena po selitvi.' },
      { bookId: skripta!.id, libraryId: dom!.id, label: 'D-040' },
      { bookId: mySystem!.id, libraryId: klub!.id, label: 'K-001' },
      { bookId: logical!.id, libraryId: klub!.id, label: 'K-002' },
    ]).returning()
    const byLabel = Object.fromEntries(copyRows.map(c => [c.label, c]))

    // Loans are inserted while the copy is still `available` (trigger loans_checkout),
    // then the copy moves to `on_loan`, exactly as the check-out service will do it.
    const checkout = async (label: string, userId: number, checkedOutAt: Date, loanDays: number, renewCount = 0) => {
      const copy = byLabel[label]!
      const [loan] = await tx.insert(loans).values({
        libraryId: copy.libraryId,
        copyId: copy.id,
        userId,
        checkedOutBy: bojan!.id,
        checkedOutAt,
        dueAt: new Date(checkedOutAt.getTime() + (renewCount + 1) * loanDays * day),
        renewCount,
      }).returning()
      await tx.update(copies).set({ status: 'on_loan' }).where(sql`${copies.id} = ${copy.id}`)
      return loan!
    }

    // CLRS: 2 of 3 on loan, one of them overdue.
    await checkout('D-001', cene!.id, daysFromNow(-10), 21)
    await checkout('D-002', eva!.id, daysFromNow(-30), 21) // overdue by 9 days
    // Uvod v podatkovne baze: on loan, renewed once, with a queue of one.
    await checkout('D-010', cene!.id, daysFromNow(-25), 21, 1)
    // A returned loan, for history.
    const past = await checkout('D-020', eva!.id, daysFromNow(-60), 21)
    await tx.update(loans).set({ returnedAt: daysFromNow(-45), returnedTo: bojan!.id }).where(sql`${loans.id} = ${past.id}`)
    await tx.update(copies).set({ status: 'available' }).where(sql`${copies.id} = ${byLabel['D-020']!.id}`)
    // Klub: one loan.
    await checkout('K-001', eva!.id, daysFromNow(-3), 14)

    await tx.insert(reservations).values([
      // Waiting for the database book (only copy on loan).
      { libraryId: dom!.id, bookId: baze!.id, userId: eva!.id, createdAt: daysFromNow(-5) },
    ])

    // Alamut: D-030 returned and held for Cene (ready reservation, copy on hold).
    const alamutCopy = byLabel['D-030']!
    await tx.update(copies).set({ status: 'on_hold' }).where(sql`${copies.id} = ${alamutCopy.id}`)
    await tx.insert(reservations).values({
      libraryId: dom!.id,
      bookId: alamut!.id,
      userId: cene!.id,
      copyId: alamutCopy.id,
      status: 'ready',
      createdAt: daysFromNow(-8),
      readyAt: daysFromNow(-1),
      readyUntil: daysFromNow(2),
    })
    // A cancelled one, for history.
    await tx.insert(reservations).values({
      libraryId: dom!.id, bookId: jsGood!.id, userId: cene!.id, status: 'cancelled', createdAt: daysFromNow(-20), closedAt: daysFromNow(-19),
    })

    return { users: { ana: ana!, bojan: bojan!, cene: cene!, dasa: dasa!, eva: eva! }, libraries: { dom: dom!, klub: klub! }, books: bookRows, copies: byLabel }
  })
}
