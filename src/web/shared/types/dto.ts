import type { LibraryRole, MembershipStatus } from '../utils/roles'

/** API output shapes (DTOs). Never database rows. Dates are ISO strings on the wire. */

export type CopyStatus = 'available' | 'on_loan' | 'on_hold' | 'lost' | 'withdrawn'
export type ReservationStatus = 'waiting' | 'ready' | 'fulfilled' | 'cancelled' | 'expired'

export interface UserDto {
  id: number
  email: string
  name: string
}

export interface MyMembershipDto {
  role: LibraryRole
  status: MembershipStatus
  blockedReason: string | null
  joinedAt: string
}

export interface LibraryRulesDto {
  loanDays: number
  maxLoans: number
  maxRenewals: number
  holdDays: number
}

export interface LibrarySummaryDto extends LibraryRulesDto {
  id: number
  name: string
  slug: string
  description: string | null
  myMembership: MyMembershipDto
  bookCount: number
  memberCount: number
  myActiveLoans: number
  myOverdueLoans: number
  myReadyReservations: number
  /** Membership requests waiting for a decision (curators and admins only, otherwise 0). */
  pendingRequests: number
}

export interface MembershipRequestDto {
  userId: number
  name: string
  email: string
  requestedAt: string
}

export interface LibraryDirectoryEntryDto {
  id: number
  name: string
  slug: string
  description: string | null
  bookCount: number
  memberCount: number
  myMembership: Pick<MyMembershipDto, 'role' | 'status'> | null
  requested: boolean
}

export type LibraryRequestStatus = 'pending' | 'approved' | 'rejected'

export interface LibraryRequestDto extends LibraryRulesDto {
  id: number
  name: string
  description: string | null
  reason: string
  status: LibraryRequestStatus
  decisionNote: string | null
  requestedBy: UserDto
  createdAt: string
  reviewedAt: string | null
  libraryId: number | null
}

export interface LibraryDetailDto extends LibrarySummaryDto {
  copyCount: number
  availableCopies: number
  /** Curator view only (null for members). */
  activeLoans: number | null
  overdueLoans: number | null
  waitingReservations: number | null
}

export interface BookSummaryDto {
  id: number
  isbn: string | null
  title: string
  authors: string
  genre: string | null
  language: string | null
  publishedYear: number | null
  coverUrl: string | null
  libraryId: number
  libraryName: string
  /** Copies that can be lent (excludes lost and withdrawn). */
  totalCopies: number
  availableCopies: number
  queueLength: number
  myLoanDueAt: string | null
  myReservation: { status: ReservationStatus, position: number | null, readyUntil: string | null } | null
}

export interface CopyDto {
  id: number
  label: string
  status: CopyStatus
  note: string | null
  addedAt: string
  /** Curators see who has / is holding the copy. */
  loan: { id: number, userId: number, userName: string, dueAt: string, overdue: boolean } | null
  heldFor: { reservationId: number, userId: number, userName: string, readyUntil: string } | null
}

export interface QueueEntryDto {
  reservationId: number
  position: number
  status: ReservationStatus
  createdAt: string
  readyUntil: string | null
  /** Curators see names; members only see their own entry named. */
  userId: number | null
  userName: string | null
  isMe: boolean
}

export interface BookDetailDto extends BookSummaryDto {
  description: string | null
  createdAt: string
  copies: CopyDto[]
  queue: QueueEntryDto[]
  reserveBlockedReason: string | null
  membership: 'active' | 'blocked' | 'requested' | null
  myLoan: { id: number, copyLabel: string, dueAt: string, renewCount: number, canRenew: boolean, renewBlockedReason: string | null } | null
}

export interface LoanDto {
  id: number
  libraryId: number
  copyId: number
  copyLabel: string
  book: { id: number, title: string, authors: string, genre: string | null }
  user: { id: number, name: string, email: string }
  checkedOutAt: string
  dueAt: string
  returnedAt: string | null
  renewCount: number
  overdue: boolean
  daysOverdue: number
  canRenew: boolean
  renewBlockedReason: string | null
}

export interface ReservationDto {
  id: number
  libraryId: number
  book: { id: number, title: string, authors: string, genre: string | null }
  user: { id: number, name: string }
  status: ReservationStatus
  position: number | null
  createdAt: string
  readyAt: string | null
  readyUntil: string | null
  closedAt: string | null
  copyLabel: string | null
}

export interface MemberDto {
  userId: number
  name: string
  email: string
  role: LibraryRole
  status: MembershipStatus
  blockedReason: string | null
  blockedAt: string | null
  joinedAt: string
  activeLoans: number
  overdueLoans: number
}

export interface CheckInResultDto {
  loan: LoanDto
  heldFor: { userId: number, userName: string, readyUntil: string } | null
}
