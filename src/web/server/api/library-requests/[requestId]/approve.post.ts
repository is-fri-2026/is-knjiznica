import { z } from 'zod'
import { reviewLibraryRequests } from '#shared/utils/abilities'
import { approveLibraryRequest, isSiteAdmin } from '../../../services/library-requests'

const params = z.object({ requestId: z.coerce.number().int().positive() })
const body = z.object({ note: optionalText(500) }).optional()

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const { requestId } = paramsValid(event, params)
  await authorize(event, reviewLibraryRequests, await isSiteAdmin(useDb(), user.id))
  const input = await readValid(event, body)
  const library = await approveLibraryRequest(useDb(), requestId, user.id, input?.note).catch(rethrowDbError)
  return { libraryId: library.id, name: library.name }
})
