import { z } from 'zod'
import { searchCatalog } from '../services/my-libraries'

const query = bookSearchQuery.extend({ library: z.coerce.number().int().positive().optional() })

export default defineEventHandler(async (event) => {
  const user = await getOptionalAuthUser(event)
  const { library, ...q } = queryValid(event, query)
  const { items, total } = await searchCatalog(useDb(), user?.id ?? null, { ...q, libraryId: library, ...pageWindow(q) })
  return toPage(items, total, q)
})
