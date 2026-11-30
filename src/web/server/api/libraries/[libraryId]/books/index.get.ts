import { z } from 'zod'
import { viewCatalog } from '#shared/utils/abilities'
import { searchBooks } from '../../../../services/catalog'
import { expireHolds } from '../../../../services/circulation'

const query = paginationQuery.extend({
  q: z.string().trim().max(200).optional(),
  genre: z.string().trim().max(60).optional(),
  language: z.string().trim().length(2).optional(),
  available: z.enum(['true', 'false']).optional().transform(v => v === 'true'),
  sort: z.enum(['title', 'newest', 'relevance']).optional(),
})

/** Story 1: search the catalogue; every book carries "available X of Y" and the queue length. */
export default defineEventHandler(async (event) => {
  const { libraryId, user, access } = await libraryContext(event)
  await authorize(event, viewCatalog, access)
  const q = queryValid(event, query)
  await expireHolds(useDb(), libraryId)
  const { items, total } = await searchBooks(useDb(), libraryId, user.id, { ...q, ...pageWindow(q) })
  return toPage(items, total, q)
})
