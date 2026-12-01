import { z } from 'zod'
import { listMyLoans } from '../../services/my-libraries'

const query = paginationQuery.extend({
  filter: z.enum(['active', 'overdue', 'returned', 'all']).default('active'),
  library: z.coerce.number().int().positive().optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const q = queryValid(event, query)
  const { items, total } = await listMyLoans(useDb(), user.id, { libraryId: q.library, filter: q.filter, ...pageWindow(q) })
  return toPage(items, total, q)
})
