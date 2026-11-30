import { z } from 'zod'
import { manageLibrary } from '#shared/utils/abilities'
import { updateLibrary } from '../../../services/libraries'

const body = z.object({ ...libraryFields, ...libraryRulesSchema }).partial()

/** Admin: name, description and loan rules. */
export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, manageLibrary, access)
  return updateLibrary(useDb(), libraryId, await readValid(event, body)).catch(rethrowDbError)
})
