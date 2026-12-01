import { z } from 'zod'
import { manageCollection } from '#shared/utils/abilities'
import { addCopy } from '../../../../../services/catalog'

const body = z.object({ label: copyLabel, note: optionalText(500) })

export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const { access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, manageCollection, access)
  const copy = await addCopy(useDb(), libraryId, bookId, await readValid(event, body)).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return copy
})
