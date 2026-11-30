import type { User } from '#auth-utils'
import { defineAbility, deny } from 'nuxt-authorization/utils'
import type { LibraryRole, MembershipStatus } from './roles'
import { hasRole, roleLabels } from './roles'

/**
 * The caller's membership in the library the request is about, or null if they
 * are not a member. Load it with `getLibraryAccess` / `requireLibraryAccess`
 * (server/utils/access.ts) before calling `authorize`.
 */
export interface LibraryAccess {
  role: LibraryRole
  status: MembershipStatus
}

/** The member an action is aimed at (block, change role, remove). */
export interface MemberTarget {
  userId: number
  role: LibraryRole
}

/**
 * Authorization rules from docs/proposal.md ("Pravila avtorizacije") and
 * docs/permissions.md (full matrix).
 * Server: `await authorize(event, ability, ...args)` after `requireAuthUser(event)`.
 * Client: `<Can :ability="ability" :args="[...]">` or `await allows(ability, ...args)`.
 *
 * - Non-members get 404 so they cannot discover a library.
 * - Members without the needed role get 403.
 * - Blocked members keep read access (catalogue, their own loans) but cannot
 *   reserve, renew or act as curator/admin until unblocked.
 */
function requireRole(access: LibraryAccess | null, required: LibraryRole, opts: { allowBlocked?: boolean } = {}) {
  if (!access) return deny({ statusCode: 404, message: 'Te knjižnice ni.' })
  if (access.status === 'blocked' && !opts.allowBlocked) {
    return deny({ statusCode: 403, message: 'Tvoje članstvo v tej knjižnici je blokirano.' })
  }
  if (!hasRole(access.role, required)) {
    return deny({ statusCode: 403, message: `Za to potrebuješ vlogo ${roleLabels[required]} v tej knjižnici.` })
  }
  return true
}

/** Own resource, or anyone's when the caller holds `role`. Read-only actions allow blocked members. */
function ownOrRole(user: User, access: LibraryAccess | null, ownerId: number, role: LibraryRole, opts: { allowBlocked?: boolean } = {}) {
  const allowed = requireRole(access, 'member', opts)
  if (allowed !== true) return allowed
  if (ownerId === user.id) return true
  // Acting on someone else's resource always needs an active membership.
  return requireRole(access, role)
}

// ---------------------------------------------------------------------------
// Account-level (no library yet)
// ---------------------------------------------------------------------------

/** Any signed-in user may create a library; they become its admin. */
export const createLibrary = defineAbility((_user: User) => true)

// ---------------------------------------------------------------------------
// Member
// ---------------------------------------------------------------------------

/** See the library's name, rules, catalogue and availability. */
export const viewLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member', { allowBlocked: true }))

/** Search the catalogue and see availability. */
export const viewCatalog = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member', { allowBlocked: true }))

/** Join a book's queue. */
export const reserveBook = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member'))

/** See a member's loans and reservations: their own (even when blocked), or anyone's for curators. */
export const viewMemberLoans = defineAbility((user: User, access: LibraryAccess | null, memberId: number) =>
  ownOrRole(user, access, memberId, 'curator', { allowBlocked: true }))

/** Renew a loan: the borrower themself, or a curator. */
export const renewLoan = defineAbility((user: User, access: LibraryAccess | null, loan: { userId: number }) =>
  ownOrRole(user, access, loan.userId, 'curator'))

/** Cancel a reservation: the member who made it (even when blocked), or a curator. */
export const cancelReservation = defineAbility((user: User, access: LibraryAccess | null, reservation: { userId: number }) =>
  ownOrRole(user, access, reservation.userId, 'curator', { allowBlocked: true }))

/**
 * Leave the library (delete one's own membership). Blocked members cannot leave,
 * so they cannot escape a block by leaving and being re-added.
 * The last admin cannot leave (database trigger `library_has_admin`).
 */
export const leaveLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member'))

// ---------------------------------------------------------------------------
// Curator
// ---------------------------------------------------------------------------

/** Add, edit, withdraw and remove books and copies; import CSV. */
export const manageCollection = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'curator'))

/** Check out and check in copies; see all loans, overdue loans and the reservation queues. */
export const manageLoans = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'curator'))

/** List the library's members (to pick a borrower, see who is blocked). */
export const viewMembers = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'curator'))

/**
 * Block or unblock a member. Curators may block plain members; admins may block
 * anyone. Nobody can block themself.
 */
export const blockMember = defineAbility((user: User, access: LibraryAccess | null, target: MemberTarget) => {
  const allowed = requireRole(access, 'curator')
  if (allowed !== true) return allowed
  if (target.userId === user.id) return deny({ statusCode: 403, message: 'Sebe ne moreš blokirati.' })
  if (target.role !== 'member' && !hasRole(access!.role, 'admin')) {
    return deny({ statusCode: 403, message: 'Skrbnika ali administratorja lahko blokira samo administrator.' })
  }
  return true
})

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

/** Edit the library's name, description and loan rules. */
export const manageLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'admin'))

/**
 * Add members, change roles and remove members. An admin may change their own
 * role or remove themself as long as another active admin remains (database
 * trigger `library_has_admin`).
 */
export const manageMembers = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'admin'))

/** Delete the library with its whole collection and history. */
export const deleteLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'admin'))
