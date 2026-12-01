import { z } from 'zod'
import { requestLibrary } from '#shared/utils/abilities'
import { submitLibraryRequest } from '../../services/library-requests'

const body = z
  .object({
    ...libraryFields,
    reason: z
      .string()
      .trim()
      .min(1, 'Napiši, za koga je knjižnica in kje so knjige.')
      .max(1000),
  })
  .extend(z.object(libraryRulesSchema).partial().shape)

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  await authorize(event, requestLibrary)
  const request = await submitLibraryRequest(
    useDb(),
    user.id,
    await readValid(event, body),
  ).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return request
})
