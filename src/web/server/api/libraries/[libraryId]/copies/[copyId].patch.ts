import { z } from 'zod'
import { manageCollection } from '#shared/utils/abilities'
import { updateCopy } from '../../../../services/catalog'

const body = z.object({
  label: copyLabel.optional(),
  note: optionalText(500).optional(),
  status: z.enum(['available', 'lost', 'withdrawn']).optional(),
})

export default defineEventHandler(async (event) => {
  const { libraryId, copyId } = routeIds(event, 'copyId')
  const { access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, manageCollection, access)
  return updateCopy(useDb(), libraryId, copyId, await readValid(event, body)).catch(rethrowDbError)
})
