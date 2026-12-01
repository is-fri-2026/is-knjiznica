import type { User } from '#auth-utils'
import { defineAbility, deny } from 'nuxt-authorization/utils'
import type { LibraryRole, MembershipStatus } from './roles'
import { hasRole, roleLabels } from './roles'

export interface LibraryAccess {
  role: LibraryRole
  status: MembershipStatus
}

export interface MemberTarget {
  userId: number
  role: LibraryRole
}

/** See docs/permissions.md for the full access matrix. */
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
  return requireRole(access, role)
}

const siteAdminOnly = (siteAdmin: boolean) =>
  siteAdmin || deny({ statusCode: 403, message: 'To lahko naredi samo skrbnik Shelfieja.' })

export const requestLibrary = defineAbility((_user: User) => true)

export const createLibrary = defineAbility((_user: User, siteAdmin: boolean) => siteAdminOnly(siteAdmin))

export const reviewLibraryRequests = defineAbility((_user: User, siteAdmin: boolean) => siteAdminOnly(siteAdmin))

export const viewLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member', { allowBlocked: true }))

export const viewCatalog = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member', { allowBlocked: true }))

export const reserveBook = defineAbility((_user: User, access: LibraryAccess | null) =>
  access ? requireRole(access, 'member') : deny({ statusCode: 403, message: 'Za rezervacijo moraš biti član te knjižnice.' }))

export const viewMemberLoans = defineAbility((user: User, access: LibraryAccess | null, memberId: number) =>
  ownOrRole(user, access, memberId, 'curator', { allowBlocked: true }))

export const renewLoan = defineAbility((user: User, access: LibraryAccess | null, loan: { userId: number }) =>
  ownOrRole(user, access, loan.userId, 'curator'))

export const cancelReservation = defineAbility((user: User, access: LibraryAccess | null, reservation: { userId: number }) =>
  ownOrRole(user, access, reservation.userId, 'curator', { allowBlocked: true }))

/**
 * Leave the library (delete one's own membership). Blocked members cannot leave,
 * so they cannot escape a block by leaving and being re-added.
 * The last admin cannot leave (database trigger `library_has_admin`).
 */
export const leaveLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'member'))

export const manageCollection = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'curator'))

export const manageLoans = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'curator'))

export const reviewMembershipRequests = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'curator'))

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

export const manageLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'admin'))

/**
 * Add members, change roles and remove members. An admin may change their own
 * role or remove themself as long as another active admin remains (database
 * trigger `library_has_admin`).
 */
export const manageMembers = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'admin'))

export const deleteLibrary = defineAbility((_user: User, access: LibraryAccess | null) =>
  requireRole(access, 'admin'))
