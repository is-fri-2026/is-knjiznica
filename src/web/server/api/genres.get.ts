import { z } from 'zod'
import { listMyGenres, listPublicGenres } from '../services/my-libraries'

const query = z.object({ library: z.coerce.number().int().positive().optional() })

/** Genres with book counts over the caller's libraries (or one of them); all libraries for a logged-out visitor. */
export default defineEventHandler(async (event) => {
  const user = await getOptionalAuthUser(event)
  const { library } = queryValid(event, query)
  return user ? listMyGenres(useDb(), user.id, library) : listPublicGenres(useDb(), library)
})
