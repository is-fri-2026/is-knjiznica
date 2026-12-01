import { and, eq, inArray } from 'drizzle-orm'
import type { AnyPgDb } from './seed-data'
import { books, copies, libraries, memberships, users } from './schema'

type ShelfTitle = [title: string, authors: string, genre: string, language?: string]

const dormShelf: ShelfTitle[] = [
  ['Deseti brat', 'Josip Jurčič', 'roman'],
  ['Visoška kronika', 'Ivan Tavčar', 'zgodovinski roman'],
  ['Cvetje v jeseni', 'Ivan Tavčar', 'povest'],
  ['Martin Krpan', 'Fran Levstik', 'povest'],
  ['Butalci', 'Fran Milčinski', 'satira'],
  ['Pod svobodnim soncem', 'Fran Saleški Finžgar', 'zgodovinski roman'],
  ['Samorastniki', 'Prežihov Voranc', 'kratka proza'],
  ['Belo se pere na devetdeset', 'Bronja Žakelj', 'roman'],
  ['Čefurji raus!', 'Goran Vojnović', 'roman'],
  ['Jugoslavija, moja dežela', 'Goran Vojnović', 'roman'],
  ['In ljubezen tudi', 'Drago Jančar', 'zgodovinski roman'],
  ['To noč sem jo videl', 'Drago Jančar', 'zgodovinski roman'],
  ['Jezero', 'Tadej Golob', 'kriminalka'],
  ['Leninov park', 'Tadej Golob', 'kriminalka'],
  ['Dolina rož', 'Tadej Golob', 'kriminalka'],
  ['The Hound of the Baskervilles', 'Arthur Conan Doyle', 'kriminalka', 'en'],
  ['Murder on the Orient Express', 'Agatha Christie', 'kriminalka', 'en'],
  ['Death on the Nile', 'Agatha Christie', 'kriminalka', 'en'],
  ['The Big Sleep', 'Raymond Chandler', 'kriminalka', 'en'],
  ['The Thursday Murder Club', 'Richard Osman', 'kriminalka', 'en'],
  ['The Spy Who Came in from the Cold', 'John le Carré', 'triler', 'en'],
  ['The Talented Mr. Ripley', 'Patricia Highsmith', 'triler', 'en'],
  ['The Fellowship of the Ring', 'J. R. R. Tolkien', 'fantazija', 'en'],
  ['A Wizard of Earthsea', 'Ursula K. Le Guin', 'fantazija', 'en'],
  ['The Tombs of Atuan', 'Ursula K. Le Guin', 'fantazija', 'en'],
  ['The Last Unicorn', 'Peter S. Beagle', 'fantazija', 'en'],
  ['Howl’s Moving Castle', 'Diana Wynne Jones', 'fantazija', 'en'],
  ['Stardust', 'Neil Gaiman', 'fantazija', 'en'],
  ['Piranesi', 'Susanna Clarke', 'fantazija', 'en'],
  ['The Night Circus', 'Erin Morgenstern', 'fantazija', 'en'],
  ['Legends & Lattes', 'Travis Baldree', 'fantazija', 'en'],
  ['The Colour of Magic', 'Terry Pratchett', 'fantazija', 'en'],
  ['Dune', 'Frank Herbert', 'znanstvena fantastika', 'en'],
  ['Foundation', 'Isaac Asimov', 'znanstvena fantastika', 'en'],
  ['Fahrenheit 451', 'Ray Bradbury', 'znanstvena fantastika', 'en'],
  ['The Left Hand of Darkness', 'Ursula K. Le Guin', 'znanstvena fantastika', 'en'],
  ['Kindred', 'Octavia E. Butler', 'znanstvena fantastika', 'en'],
  ['The Hitchhiker’s Guide to the Galaxy', 'Douglas Adams', 'znanstvena fantastika', 'en'],
  ['Never Let Me Go', 'Kazuo Ishiguro', 'znanstvena fantastika', 'en'],
  ['The Martian', 'Andy Weir', 'znanstvena fantastika', 'en'],
  ['Annihilation', 'Jeff VanderMeer', 'znanstvena fantastika', 'en'],
  ['Klara and the Sun', 'Kazuo Ishiguro', 'znanstvena fantastika', 'en'],
  ['A Brief History of Time', 'Stephen Hawking', 'poljudna znanost', 'en'],
  ['Cosmos', 'Carl Sagan', 'poljudna znanost', 'en'],
  ['Entangled Life', 'Merlin Sheldrake', 'poljudna znanost', 'en'],
  ['The Hidden Life of Trees', 'Peter Wohlleben', 'narava', 'en'],
  ['Silent Spring', 'Rachel Carson', 'narava', 'en'],
  ['Braiding Sweetgrass', 'Robin Wall Kimmerer', 'esejistika', 'en'],
  ['Thinking, Fast and Slow', 'Daniel Kahneman', 'psihologija', 'en'],
  ['The Design of Everyday Things', 'Don Norman', 'oblikovanje', 'en'],
  ['Ways of Seeing', 'John Berger', 'umetnost', 'en'],
  ['The Story of Art', 'E. H. Gombrich', 'umetnost', 'en'],
  ['Pesmi štirih', 'Kajetan Kovič, Janez Menart, Tone Pavček, Ciril Zlobec', 'poezija'],
  ['Integrali', 'Srečko Kosovel', 'poezija'],
  ['Čaša nesmrtnosti', 'Oton Župančič', 'poezija'],
  ['Maček Muri', 'Kajetan Kovič', 'otroška književnost'],
  ['Muca Copatarica', 'Ela Peroci', 'otroška književnost'],
  ['Kekec nad samotnim breznom', 'Josip Vandot', 'mladinska književnost'],
  ['Matilda', 'Roald Dahl', 'mladinska književnost', 'en'],
  ['Mali princ', 'Antoine de Saint-Exupéry', 'mladinska književnost'],
  ['Steve Jobs', 'Walter Isaacson', 'biografija', 'en'],
  ['The Diary of a Young Girl', 'Anne Frank', 'dnevnik', 'en'],
  ['A Walk in the Woods', 'Bill Bryson', 'potopis', 'en'],
  ['Sophie’s World', 'Jostein Gaarder', 'filozofija', 'en'],
]

const chessShelf: ShelfTitle[] = [
  ['The Amateur’s Mind', 'Jeremy Silman', 'šah', 'en'],
  ['Chess Fundamentals', 'José Raúl Capablanca', 'šah', 'en'],
  ['The Art of Attack in Chess', 'Vladimir Vuković', 'šah', 'en'],
  ['Zurich International Chess Tournament, 1953', 'David Bronstein', 'šah', 'en'],
  ['How to Beat Your Dad at Chess', 'Murray Chandler', 'šah', 'en'],
  ['The Life and Games of Mikhail Tal', 'Mikhail Tal', 'šah', 'en'],
]

export async function insertExpandedShelf(tx: AnyPgDb, domId: number, klubId: number) {
  const shelf = [{ libraryId: domId, titles: dormShelf, prefix: 'D' }, { libraryId: klubId, titles: chessShelf, prefix: 'K' }]
    .flatMap(({ libraryId, titles, prefix }) => titles.map(([title, authors, genre, language = 'sl'], index) => ({
      book: { libraryId, title, authors, genre, language },
      label: `DEMO-${prefix}-${100 + index}`,
    })))
  const key = ({ libraryId, title, authors }: { libraryId: number, title: string, authors: string }) =>
    JSON.stringify([libraryId, title, authors])
  const existing = await tx.select({ libraryId: books.libraryId, title: books.title, authors: books.authors })
    .from(books).where(inArray(books.libraryId, [domId, klubId]))
  const seen = new Set(existing.map(key))
  const missing = shelf.filter(({ book }) => !seen.has(key(book)))
  if (!missing.length) return []

  const labels = new Map(missing.map(({ book, label }) => [key(book), label]))
  const added = await tx.insert(books).values(missing.map(({ book }) => book)).returning()
  await tx.insert(copies).values(added.map(book => ({ bookId: book.id, libraryId: book.libraryId, label: labels.get(key(book))! })))
  return added
}

export async function expandDemoCatalog(db: AnyPgDb) {
  return db.transaction(async (tx) => {
    const targets = await tx.select({ id: libraries.id, slug: libraries.slug }).from(libraries)
      .innerJoin(memberships, and(eq(memberships.libraryId, libraries.id), eq(memberships.role, 'admin')))
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(and(
        inArray(libraries.slug, ['dom-ivana-cankarja', 'sk-trdnjava']),
        inArray(users.email, ['ana@shelfie.test', 'eva@shelfie.test']),
      ))
      .orderBy(libraries.id)
      .for('update', { of: libraries })
    const dom = targets.find(l => l.slug === 'dom-ivana-cankarja')
    const klub = targets.find(l => l.slug === 'sk-trdnjava')
    if (!dom || !klub) throw new Error('The demo libraries and their demo administrators were not found.')
    return insertExpandedShelf(tx, dom.id, klub.id)
  })
}
