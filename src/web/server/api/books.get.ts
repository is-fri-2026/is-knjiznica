import { z } from 'zod'
import { searchMyCatalog, searchPublicCatalog } from '../services/my-libraries'

const query = paginationQuery.extend({
  q: z.string().trim().max(200).optional(),
  genre: z.string().trim().max(60).optional(),
  language: z.string().trim().length(2).optional(),
  available: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  sort: z.enum(['title', 'newest', 'relevance']).optional(),
  /** Only this library (must be one of the caller's; any library for a logged-out visitor). */
  library: z.coerce.number().int().positive().optional(),
})

/**
 * Story 1 across libraries: search the catalogues of every library the caller belongs to.
 * A logged-out visitor searches every library, read-only.
 */
export default defineEventHandler(async (event) => {
  const user = await getOptionalAuthUser(event)
  const { library, ...q } = queryValid(event, query)
  const search = { ...q, libraryId: library, ...pageWindow(q) }
  const { items, total } = user ? await searchMyCatalog(useDb(), user.id, search) : await searchPublicCatalog(useDb(), search)
  return toPage(items, total, q)
})
