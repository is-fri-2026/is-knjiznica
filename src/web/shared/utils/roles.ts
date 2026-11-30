/** Roles a user can hold in one library, lowest to highest. */
export const libraryRoles = ['member', 'curator', 'admin'] as const

export type LibraryRole = (typeof libraryRoles)[number]

/** A blocked member keeps read access but cannot borrow, reserve or renew. */
export const membershipStatuses = ['active', 'blocked'] as const

export type MembershipStatus = (typeof membershipStatuses)[number]

/** True when `role` is at least `required` (admin ⊃ curator ⊃ member). */
export function hasRole(role: LibraryRole | null | undefined, required: LibraryRole): boolean {
  if (!role) return false
  return libraryRoles.indexOf(role) >= libraryRoles.indexOf(required)
}

/** Slovenian names of the roles, for messages and the UI. */
export const roleLabels: Record<LibraryRole, string> = { member: 'član', curator: 'skrbnik', admin: 'administrator' }
