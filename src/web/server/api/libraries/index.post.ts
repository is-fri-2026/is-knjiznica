import { z } from 'zod'
import { createLibrary as canCreateLibrary } from '#shared/utils/abilities'
import { createLibrary } from '../../services/libraries'
import { isSiteAdmin } from '../../services/library-requests'

const body = z.object({
  ...libraryFields,
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Samo male črke, številke in vezaji.').max(60).optional(),
}).extend(z.object(libraryRulesSchema).partial().shape)

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  await authorize(event, canCreateLibrary, await isSiteAdmin(useDb(), user.id))
  const library = await createLibrary(useDb(), user.id, await readValid(event, body)).catch(rethrowDbError)
  setResponseStatus(event, 201)
  setResponseHeader(event, 'Location', `/api/libraries/${library.id}`)
  return library
})
