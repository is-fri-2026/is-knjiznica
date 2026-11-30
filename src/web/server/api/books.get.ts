import { z } from 'zod'
import { searchMyCatalog } from '../services/my-libraries'

const query = paginationQuery.extend({
  q: z.string().trim().max(200).optional(),
  genre: z.string().trim().max(60).optional(),
  language: z.string().trim().length(2).optional(),
  available: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  sort: z.enum(['title', 'newest', 'relevance']).optional(),
  /** Only this library (must be one of the caller's). */
  library: z.coerce.number().int().positive().optional(),
})

/** Story 1 across libraries: search the catalogues of every library the caller belongs to. */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const { library, ...q } = queryValid(event, query)
  const { items, total } = await searchMyCatalog(useDb(), user.id, { ...q, libraryId: library, ...pageWindow(q) })
  return toPage(items, total, q)
})
