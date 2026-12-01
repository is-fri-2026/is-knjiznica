import { z } from 'zod'
import { listPublicGenres } from '../services/my-libraries'

const query = z.object({ library: z.coerce.number().int().positive().optional() })

export default defineEventHandler((event) => {
  const { library } = queryValid(event, query)
  return listPublicGenres(useDb(), library)
})
