export const libraryRoles = ['member', 'curator', 'admin'] as const

export type LibraryRole = (typeof libraryRoles)[number]

export const membershipStatuses = ['active', 'blocked'] as const

export type MembershipStatus = (typeof membershipStatuses)[number]

/** True when `role` is at least `required` (admin ⊃ curator ⊃ member). */
export function hasRole(role: LibraryRole | null | undefined, required: LibraryRole): boolean {
  if (!role) return false
  return libraryRoles.indexOf(role) >= libraryRoles.indexOf(required)
}

export const roleLabels: Record<LibraryRole, string> = { member: 'član', curator: 'skrbnik', admin: 'administrator' }
