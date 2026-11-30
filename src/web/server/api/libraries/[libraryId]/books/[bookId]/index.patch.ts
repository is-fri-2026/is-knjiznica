import { z } from 'zod'
import { manageCollection } from '#shared/utils/abilities'
import { updateBook } from '../../../../../services/catalog'

const body = z.object(bookFields).partial()

/** Story 2: edit a book. */
export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const { access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, manageCollection, access)
  return updateBook(useDb(), libraryId, bookId, await readValid(event, body)).catch(rethrowDbError)
})
