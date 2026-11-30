import { viewCatalog } from '#shared/utils/abilities'
import { getBookDetail } from '../../../../../services/catalog'
import { expireHolds } from '../../../../../services/circulation'

/**
 * The book page: copies, queue, and what the caller may do.
 * A logged-out visitor sees any library's book read-only (no names, nothing of their own).
 */
export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  if (!(await getOptionalAuthUser(event))) {
    await expireHolds(useDb(), libraryId)
    return getBookDetail(useDb(), libraryId, bookId, null, null)
  }
  const { user, access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, viewCatalog, access)
  await expireHolds(useDb(), libraryId)
  return getBookDetail(useDb(), libraryId, bookId, user.id, access!)
})
