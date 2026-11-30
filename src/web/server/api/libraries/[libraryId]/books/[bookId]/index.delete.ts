import { manageCollection } from '#shared/utils/abilities'
import { deleteBook } from '../../../../../services/catalog'

/** Story 2: remove a book that has no loan history. */
export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const { access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, manageCollection, access)
  await deleteBook(useDb(), libraryId, bookId).catch(rethrowDbError)
  setResponseStatus(event, 204)
  return null
})
