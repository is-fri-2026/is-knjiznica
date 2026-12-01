import { requestMembership } from '../../../../services/libraries'

export default defineEventHandler(async (event) => {
  const { libraryId } = routeIds(event)
  const user = await requireAuthUser(event)
  const request = await requestMembership(useDb(), libraryId, user.id).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return request
})
