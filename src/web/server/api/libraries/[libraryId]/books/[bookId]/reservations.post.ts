import { reserveBook } from '#shared/utils/abilities'
import { reserve } from '../../../../../services/circulation'

/** Story 5: join the queue for a book with no copy on the shelf. */
export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const { user, access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, reserveBook, access)
  const reservation = await reserve(useDb(), user.id, libraryId, bookId).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return reservation
})
