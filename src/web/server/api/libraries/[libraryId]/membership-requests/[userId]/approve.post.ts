import { reviewMembershipRequests } from '#shared/utils/abilities'
import { approveMembershipRequest } from '../../../../../services/libraries'

export default defineEventHandler(async (event) => {
  const { libraryId, userId } = routeIds(event, 'userId')
  const { access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, reviewMembershipRequests, access)
  const result = await approveMembershipRequest(useDb(), libraryId, userId).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return result
})
