import type { BookSummaryDto } from '#shared/types/dto'

const DAY = 24 * 60 * 60 * 1000

const shortDate = new Intl.DateTimeFormat('sl-SI', { day: 'numeric', month: 'numeric' })
const longDate = new Intl.DateTimeFormat('sl-SI', { day: 'numeric', month: 'long', year: 'numeric' })
const weekdayDate = new Intl.DateTimeFormat('sl-SI', { weekday: 'long', day: 'numeric', month: 'long' })

export const formatShort = (iso: string) => shortDate.format(new Date(iso))
export const formatLong = (iso: string) => longDate.format(new Date(iso))
export const formatWeekday = (iso: string) => weekdayDate.format(new Date(iso))

export function daysUntil(iso: string, now = Date.now()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const end = new Date(iso)
  end.setHours(0, 0, 0, 0)
  return Math.round((end.getTime() - start.getTime()) / DAY)
}

export function relativeDays(iso: string) {
  const d = daysUntil(iso)
  if (d === 0) return 'danes'
  if (d === 1) return 'jutri'
  if (d === -1) return 'včeraj'
  if (d > 1) return `čez ${d} ${plural(d, ['dan', 'dneva', 'dni', 'dni'])}`
  return `pred ${-d} ${plural(-d, ['dnevom', 'dnevoma', 'dnevi', 'dnevi'])}`
}

export function bookAvailability(book: BookSummaryDto) {
  const reservation = book.myReservation
  if (reservation?.status === 'ready') return { tone: 'held', label: 'Čaka te' }
  if (book.myLoanDueAt) {
    return daysUntil(book.myLoanDueAt) < 0
      ? { tone: 'overdue', label: 'Zamuda' }
      : { tone: 'mine', label: 'Pri tebi' }
  }
  if (reservation?.status === 'waiting') return { tone: 'queued', label: `${reservation.position ?? '?'}. v vrsti` }
  if (book.totalCopies === 0) return { tone: 'none', label: 'Ni izvodov' }
  if (book.availableCopies > 0) {
    return { tone: 'available', label: `Na voljo ${book.availableCopies}/${book.totalCopies}` }
  }
  return { tone: 'out', label: 'Ni na voljo' }
}
