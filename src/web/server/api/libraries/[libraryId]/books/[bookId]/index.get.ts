import { viewCatalog } from '#shared/utils/abilities'
import { getBookDetail } from '../../../../../services/catalog'
import { expireHolds } from '../../../../../services/circulation'

/** The book page: copies, queue, and what the caller may do. */
export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const { user, access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, viewCatalog, access)
  await expireHolds(useDb(), libraryId)
  return getBookDetail(useDb(), libraryId, bookId, user.id, access!)
})
