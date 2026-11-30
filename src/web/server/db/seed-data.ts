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

    // More titles so the catalogue looks lived in; all their copies are on the shelf.
    const shelfBooks = []
    for (const { library, copyLabels, ...book } of MORE_BOOKS) {
      const libraryId = library === 'dom' ? dom!.id : klub!.id
      const [row] = await tx.insert(books).values({ ...book, libraryId }).returning()
      await tx.insert(copies).values(copyLabels.map(label => ({ bookId: row!.id, libraryId, label })))
      shelfBooks.push(row!)
    }

    return { users: { ana: ana!, bojan: bojan!, cene: cene!, dasa: dasa!, eva: eva! }, libraries: { dom: dom!, klub: klub! }, books: [...bookRows, ...shelfBooks], copies: byLabel }
  })
}

/** Titles beyond the ones the tests rely on, with the labels of their copies. */
export const MORE_BOOKS: Array<{
  library: 'dom' | 'klub'
  isbn: string | null
  title: string
  authors: string
  genre: string
  language: string
  publishedYear: number
  description: string
  copyLabels: string[]
}> = [
  { library: 'dom', isbn: '9780132350884', title: 'Clean Code', authors: 'Robert C. Martin', genre: 'računalništvo', language: 'en', publishedYear: 2008, description: 'Kako pisati berljivo kodo: imena, funkcije, komentarji in preoblikovanje.', copyLabels: ['D-050', 'D-051'] },
  { library: 'dom', isbn: '9780135957059', title: 'The Pragmatic Programmer', authors: 'David Thomas, Andrew Hunt', genre: 'računalništvo', language: 'en', publishedYear: 2019, description: 'Nasveti za vsakdanje delo programerja, od avtomatizacije do sodelovanja v ekipi.', copyLabels: ['D-052'] },
  { library: 'dom', isbn: '9781449373320', title: 'Designing Data-Intensive Applications', authors: 'Martin Kleppmann', genre: 'računalništvo', language: 'en', publishedYear: 2017, description: 'Podatkovne baze, replikacija, porazdeljeni sistemi in obdelava tokov podatkov.', copyLabels: ['D-053'] },
  { library: 'dom', isbn: '9781098125974', title: 'Hands-On Machine Learning with Scikit-Learn, Keras, and TensorFlow', authors: 'Aurélien Géron', genre: 'računalništvo', language: 'en', publishedYear: 2022, description: 'Praktičen uvod v strojno učenje in nevronske mreže s primeri v Pythonu.', copyLabels: ['D-054', 'D-055'] },
  { library: 'dom', isbn: '9780262510875', title: 'Structure and Interpretation of Computer Programs', authors: 'Harold Abelson, Gerald Jay Sussman', genre: 'računalništvo', language: 'en', publishedYear: 1996, description: 'Klasičen učbenik programiranja v jeziku Scheme: abstrakcija, rekurzija in interpreterji.', copyLabels: ['D-056'] },
  { library: 'dom', isbn: '9780465026562', title: 'Gödel, Escher, Bach', authors: 'Douglas R. Hofstadter', genre: 'matematika', language: 'en', publishedYear: 1999, description: 'Logika, glasba in umetnost: kako iz preprostih pravil nastane zavest.', copyLabels: ['D-057'] },
  { library: 'dom', isbn: '9780062316097', title: 'Sapiens', authors: 'Yuval Noah Harari', genre: 'zgodovina', language: 'en', publishedYear: 2015, description: 'Kratka zgodovina človeštva od kognitivne do znanstvene revolucije.', copyLabels: ['D-058'] },
  { library: 'dom', isbn: '9780451524935', title: '1984', authors: 'George Orwell', genre: 'roman', language: 'en', publishedYear: 1950, description: 'Distopični roman o nadzoru, propagandi in Velikem bratu.', copyLabels: ['D-059', 'D-060'] },
  { library: 'dom', isbn: '9780547928227', title: 'The Hobbit', authors: 'J. R. R. Tolkien', genre: 'fantazija', language: 'en', publishedYear: 2012, description: 'Bilbo Bisagin se z dvanajstimi škrati odpravi po zaklad, ki ga varuje zmaj.', copyLabels: ['D-061'] },
  { library: 'dom', isbn: null, title: 'Na klancu', authors: 'Ivan Cankar', genre: 'roman', language: 'sl', publishedYear: 1902, description: 'Zgodba Francke in njene družine, ki se vse življenje vzpenja po klancu revščine.', copyLabels: ['D-062'] },
  { library: 'dom', isbn: null, title: 'Poezije', authors: 'France Prešeren', genre: 'poezija', language: 'sl', publishedYear: 1847, description: 'Zbirka Prešernovih pesmi, med njimi Sonetni venec in Krst pri Savici.', copyLabels: ['D-063'] },
  { library: 'klub', isbn: '9780553263152', title: 'Bobby Fischer Teaches Chess', authors: 'Bobby Fischer, Stuart Margulies, Donn Mosenfelder', genre: 'šah', language: 'en', publishedYear: 1972, description: 'Programiran učbenik z več sto nalogami za matiranje nasprotnika.', copyLabels: ['K-003'] },
  { library: 'klub', isbn: '9781890085100', title: 'Silman\'s Complete Endgame Course', authors: 'Jeremy Silman', genre: 'šah', language: 'en', publishedYear: 2007, description: 'Končnice, razvrščene po ratingu igralca: od začetnika do mojstra.', copyLabels: ['K-004'] },
]
