const cloth = ['#435447', '#794839', '#354c59', '#695138', '#345a56', '#624253', '#755b31', '#4b4d60']
const stamps = ['tree', 'castle', 'orbit', 'knight', 'quill', 'moon'] as const

export function coverStyle(book: { id: number, title: string, genre?: string | null }) {
  let hash = 2166136261
  for (const char of book.title) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  const index = (hash ^ book.id) >>> 0
  const genre = book.genre ?? ''
  const motif = /šah/i.test(genre) ? 'knight' : /poez|pesm/i.test(genre) ? 'quill' : /fantaz/i.test(genre) ? 'moon' : /računal|matem/i.test(genre) ? 'orbit' : stamps[index % stamps.length]
  return { bg: cloth[index % cloth.length], motif }
}

/** Slovenian number agreement for copy counts and due dates. */
export function plural(n: number, forms: [string, string, string, string]) {
  const mod100 = Math.abs(n) % 100
  if (mod100 === 1) return forms[0]
  if (mod100 === 2) return forms[1]
  if (mod100 === 3 || mod100 === 4) return forms[2]
  return forms[3]
}
