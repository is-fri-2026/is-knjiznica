import { deleteLibrary as canDelete } from '#shared/utils/abilities'
import { deleteLibrary } from '../../../services/libraries'

/** Admin: deletes the library with its collection and history. */
export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, canDelete, access)
  await deleteLibrary(useDb(), libraryId)
  setResponseStatus(event, 204)
  return null
})
