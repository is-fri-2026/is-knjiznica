import type { BookSummaryDto } from '#shared/types/dto'

/** What the obi band on a cover says. One tone per meaning, used everywhere. */
export type ObiTone = 'held' | 'mine' | 'overdue' | 'queued' | 'available' | 'out' | 'none'

export interface ObiStatus {
  tone: ObiTone
  headline: string
  detail: string
}

const DAY = 24 * 60 * 60 * 1000

const shortDate = new Intl.DateTimeFormat('sl-SI', { day: 'numeric', month: 'numeric' })
const longDate = new Intl.DateTimeFormat('sl-SI', { day: 'numeric', month: 'long', year: 'numeric' })
const weekdayDate = new Intl.DateTimeFormat('sl-SI', { weekday: 'long', day: 'numeric', month: 'long' })

export const formatShort = (iso: string) => shortDate.format(new Date(iso))
export const formatLong = (iso: string) => longDate.format(new Date(iso))
export const formatWeekday = (iso: string) => weekdayDate.format(new Date(iso))

/** Whole days from now until `iso` (negative when it has passed). */
export function daysUntil(iso: string, now = Date.now()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(iso)
  end.setHours(0, 0, 0, 0)
  return Math.round((end.getTime() - start.getTime()) / DAY)
}

/** "danes", "jutri", "čez 4 dni", "včeraj", "pred 3 dnevi". */
export function relativeDays(iso: string) {
  const d = daysUntil(iso)
  if (d === 0) return 'danes'
  if (d === 1) return 'jutri'
  if (d === -1) return 'včeraj'
  if (d > 1) return `čez ${d} ${plural(d, ['dan', 'dneva', 'dni', 'dni'])}`
  return `pred ${-d} ${plural(-d, ['dnevom', 'dnevoma', 'dnevi', 'dnevi'])}`
}

export function obiStatus(book: BookSummaryDto): ObiStatus {
  const r = book.myReservation
  if (r?.status === 'ready') {
    return { tone: 'held', headline: 'Čaka te', detail: r.readyUntil ? `prevzemi do ${formatShort(r.readyUntil)}` : 'prevzemi pri skrbniku' }
  }
  if (book.myLoanDueAt) {
    const overdue = daysUntil(book.myLoanDueAt) < 0
    return overdue
      ? { tone: 'overdue', headline: 'Zamuda', detail: `rok je bil ${formatShort(book.myLoanDueAt)}` }
      : { tone: 'mine', headline: 'Pri tebi', detail: `vrni do ${formatShort(book.myLoanDueAt)}` }
  }
  if (r?.status === 'waiting') {
    return { tone: 'queued', headline: `${r.position ?? '?'}. v vrsti`, detail: book.queueLength > 1 ? `od ${book.queueLength} čakajočih` : 'si naslednji' }
  }
  if (book.totalCopies === 0) return { tone: 'none', headline: 'Ni izvodov', detail: 'trenutno ni na polici' }
  if (book.availableCopies > 0) {
    return { tone: 'available', headline: `Na voljo ${book.availableCopies}/${book.totalCopies}`, detail: 'na polici zdaj' }
  }
  return {
    tone: 'out',
    headline: 'Izposojeno',
    detail: book.queueLength > 0 ? `${book.queueLength} ${plural(book.queueLength, ['čaka', 'čakata', 'čakajo', 'čaka'])} v vrsti` : 'rezerviraj in počakaj',
  }
}

/** Tailwind classes per tone: background + text that passes contrast. */
export const obiClasses: Record<ObiTone, string> = {
  held: 'bg-sun text-ink-950',
  mine: 'bg-paper text-ink-950',
  overdue: 'bg-ember text-ink-950',
  queued: 'bg-sky text-ink-950',
  available: 'bg-mint text-ink-950',
  out: 'bg-ink-800 text-ink-50',
  none: 'bg-ink-700 text-ink-200',
}
