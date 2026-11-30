import { z } from 'zod'
import { manageCollection } from '#shared/utils/abilities'
import { createBook } from '../../../../services/catalog'

const body = z.object({ ...bookFields, copyLabels: z.array(copyLabel).max(50).default([]) })

/** Story 2: add a book with its copies. */
export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, manageCollection, access)
  const book = await createBook(useDb(), libraryId, await readValid(event, body)).catch(rethrowDbError)
  setResponseStatus(event, 201)
  setResponseHeader(event, 'Location', `/api/libraries/${libraryId}/books/${book.id}`)
  return book
})
