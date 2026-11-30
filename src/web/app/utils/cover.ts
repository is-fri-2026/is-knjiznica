/**
 * Generated bunko-style covers. No library has cover scans, so every book gets a
 * deterministic cel-coloured cover from its title and genre: same book, same cover,
 * on every screen.
 */

export type CoverMotif = 'circuit' | 'terminal' | 'graph' | 'database' | 'moon' | 'geometry' | 'knight' | 'column' | 'feather' | 'stars'

export interface CoverStyle {
  bg: string
  accent: string
  ink: string
  /** Text colour on the cover. */
  fg: string
  motif: CoverMotif
  /** Composition of the motif (0–2), so books of one genre do not look alike. */
  variant: 0 | 1 | 2
  /** Ambient light the wall takes on when this cover is focused. */
  glow: string
}

const palettes: Array<Omit<CoverStyle, 'motif' | 'ink' | 'variant'>> = [
  { bg: '#ff9db5', accent: '#fff1a8', fg: '#1a1630', glow: '#ff6a9f' },
  { bg: '#7fdcff', accent: '#ffffff', fg: '#1a1630', glow: '#6cc7ff' },
  { bg: '#c4a3ff', accent: '#ffe27a', fg: '#1a1630', glow: '#9b7cff' },
  { bg: '#ffd86b', accent: '#ff6a9f', fg: '#1a1630', glow: '#ffc53d' },
  { bg: '#8ef0c2', accent: '#ffffff', fg: '#1a1630', glow: '#3ee0a8' },
  { bg: '#ff8a6b', accent: '#ffe9c7', fg: '#1a1630', glow: '#ff7a59' },
  { bg: '#5f7bff', accent: '#ffd23f', fg: '#ffffff', glow: '#5f7bff' },
  { bg: '#2e2758', accent: '#ff6a9f', fg: '#ffffff', glow: '#7d6bff' },
  { bg: '#f6f3ea', accent: '#ff4f8b', fg: '#1a1630', glow: '#ff94bb' },
]

/** Each genre has one or more drawings; a book picks one by its hash, so a row is not all the same art. */
const motifByGenre: Array<[RegExp, CoverMotif | CoverMotif[]]> = [
  [/ra[čc]unal|program|informat|podatk|algoritm|splet/i, ['circuit', 'terminal', 'graph', 'database']],
  [/roman|proz|leposlov|fantazij|pravlji|zgodb/i, 'moon'],
  [/matemat|fizik|geometr|statist|logik/i, 'geometry'],
  [/[šs]ah|chess|igr/i, 'knight'],
  [/zgodovin|filozof|umetnost|arhitekt/i, 'column'],
  [/poezij|pesm|lirik|jezik/i, 'feather'],
]

/** FNV-1a, so the cover never changes between renders. */
function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function coverStyle(book: { id: number, title: string, genre?: string | null }): CoverStyle {
  const h = hash(`${book.id}:${book.title}`)
  const palette = palettes[h % palettes.length]!
  const found = motifByGenre.find(([re]) => re.test(book.genre ?? ''))?.[1] ?? 'stars'
  const motif = Array.isArray(found) ? found[(h >>> 11) % found.length]! : found
  const variant = ((h >>> 7) % 3) as 0 | 1 | 2
  return { ...palette, ink: '#1a1630', motif, variant }
}

/** Slovenian plural: 1 izvod, 2 izvoda, 3 izvodi, 5 izvodov. */
export function plural(n: number, forms: [string, string, string, string]) {
  const mod100 = Math.abs(n) % 100
  if (mod100 === 1) return forms[0]
  if (mod100 === 2) return forms[1]
  if (mod100 === 3 || mod100 === 4) return forms[2]
  return forms[3]
}
