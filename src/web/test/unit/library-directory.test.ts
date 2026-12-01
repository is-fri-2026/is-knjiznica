import { describe, expect, it } from 'vitest'
import { groupLibraries } from '../../app/utils/library-directory'

const libraries = [
  { id: 1, name: 'Šahovski klub', bookCount: 13 },
  { id: 2, name: 'Čitalnica', bookCount: 13 },
  { id: 3, name: 'Cankarjeva knjižnica', bookCount: 0 },
  { id: 4, name: 'Zelena knjižnica', bookCount: 50 },
  { id: 5, name: 'Cvetlična čitalnica', bookCount: 4 },
]

describe('the library directory', () => {
  it('groups by Slovenian initials and sorts each group by name', () => {
    const groups = groupLibraries(libraries, 'name')
    expect(groups.map(g => [g.letter, g.libraries.map(l => l.id)])).toEqual([
      ['C', [3, 5]],
      ['Č', [2]],
      ['Š', [1]],
      ['Z', [4]],
    ])
  })

  it('puts the largest collections first and breaks ties by name', () => {
    const groups = groupLibraries(libraries, 'books')
    expect(groups).toHaveLength(1)
    expect(groups[0]?.letter).toBeNull()
    expect(groups[0]?.libraries.map(l => l.id)).toEqual([4, 2, 1, 5, 3])
  })
})
