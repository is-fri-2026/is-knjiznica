import type { LibraryDirectoryEntryDto } from '#shared/types/dto'

export type LibrarySort = 'name' | 'books'

const names = new Intl.Collator('sl', { numeric: true })
type DirectoryEntry = Pick<LibraryDirectoryEntryDto, 'id' | 'name' | 'bookCount'>

export function groupLibraries<T extends DirectoryEntry>(libraries: readonly T[], sort: LibrarySort) {
  const byName = (a: T, b: T) => names.compare(a.name, b.name) || a.id - b.id
  if (sort === 'books') {
    return [{ letter: null, libraries: [...libraries].sort((a, b) => b.bookCount - a.bookCount || byName(a, b)) }]
  }

  const groups = new Map<string, T[]>()
  for (const library of [...libraries].sort(byName)) {
    const letter = library.name.trim().normalize('NFC').match(/^\p{L}/u)?.[0].toLocaleUpperCase('sl') ?? '#'
    const group = groups.get(letter)
    if (group) group.push(library)
    else groups.set(letter, [library])
  }
  return [...groups].map(([letter, libraries]) => ({ letter, libraries }))
}
