import { z } from 'zod'
import { blockMember, manageMembers } from '#shared/utils/abilities'
import { libraryRoles } from '#shared/utils/roles'
import { changeRole, getMembership, setBlocked } from '../../../../services/libraries'

const body = z.object({
  role: z.enum(libraryRoles).optional(),
  status: z.enum(['active', 'blocked']).optional(),
  blockedReason: z.string().trim().max(300).nullish(),
}).refine(b => b.role || b.status, { message: 'Ni sprememb.' })

/** Story 7 + 8: block/unblock (curators: plain members; admins: anyone) and change role (admins). */
export default defineEventHandler(async (event) => {
  const { libraryId, userId } = routeIds(event, 'userId')
  const { access } = await requireLibraryAccess(event, libraryId)
  // Hide the library from non-members before revealing anything about its members.
  if (!access) throw notFound('Te knjižnice ni.')
  const input = await readValid(event, body)
  const target = await getMembership(useDb(), libraryId, userId)

  if (input.status && input.status !== target.status) {
    await authorize(event, blockMember, access, { userId, role: target.role })
    await setBlocked(useDb(), libraryId, userId, input.status === 'blocked', input.blockedReason).catch(rethrowDbError)
  }
  if (input.role && input.role !== target.role) {
    await authorize(event, manageMembers, access)
    await changeRole(useDb(), libraryId, userId, input.role).catch(rethrowDbError)
  }
  return getMembership(useDb(), libraryId, userId)
})
