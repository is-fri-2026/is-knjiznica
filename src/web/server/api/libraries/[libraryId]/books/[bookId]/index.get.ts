import { getBookDetail } from '../../../../../services/catalog'
import { expireHolds } from '../../../../../services/circulation'
import { hasMembershipRequest } from '../../../../../services/libraries'

export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const user = await getOptionalAuthUser(event)
  await expireHolds(useDb(), libraryId)
  if (!user) return getBookDetail(useDb(), libraryId, bookId, null, null)
  const { access } = await requireLibraryAccess(event, libraryId)
  const requested = !access && await hasMembershipRequest(useDb(), libraryId, user.id)
  return getBookDetail(useDb(), libraryId, bookId, user.id, access, requested)
})
