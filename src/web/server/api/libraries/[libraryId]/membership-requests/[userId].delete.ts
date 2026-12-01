import { reviewMembershipRequests } from '#shared/utils/abilities'
import { deleteMembershipRequest } from '../../../../services/libraries'

export default defineEventHandler(async (event) => {
  const { libraryId, userId } = routeIds(event, 'userId')
  const { user, access } = await requireLibraryAccess(event, libraryId)
  if (user.id !== userId) await authorize(event, reviewMembershipRequests, access)
  await deleteMembershipRequest(useDb(), libraryId, userId)
  setResponseStatus(event, 204)
  return null
})
