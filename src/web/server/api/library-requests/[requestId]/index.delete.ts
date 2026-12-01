import { z } from 'zod'
import { withdrawLibraryRequest } from '../../../services/library-requests'

const params = z.object({ requestId: z.coerce.number().int().positive() })

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const { requestId } = paramsValid(event, params)
  await withdrawLibraryRequest(useDb(), requestId, user.id)
  setResponseStatus(event, 204)
  return null
})
