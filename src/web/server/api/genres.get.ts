import { z } from 'zod'
import { listMyGenres } from '../services/my-libraries'

const query = z.object({ library: z.coerce.number().int().positive().optional() })

/** Genres with book counts over the caller's libraries (or one of them). */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const { library } = queryValid(event, query)
  return listMyGenres(useDb(), user.id, library)
})
