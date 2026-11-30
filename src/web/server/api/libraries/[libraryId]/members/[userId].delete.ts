import { leaveLibrary, manageMembers } from '#shared/utils/abilities'
import { getMembership, removeMember } from '../../../../services/libraries'

/** Story 8: admin removes a member, or a member leaves (themself). */
export default defineEventHandler(async (event) => {
  const { libraryId, userId } = routeIds(event, 'userId')
  const { user, access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, userId === user.id ? leaveLibrary : manageMembers, access)
  await getMembership(useDb(), libraryId, userId)
  await removeMember(useDb(), libraryId, userId).catch(rethrowDbError)
  setResponseStatus(event, 204)
  return null
})
