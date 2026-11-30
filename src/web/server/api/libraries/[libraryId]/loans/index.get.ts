import { z } from 'zod'
import { manageLoans, viewMemberLoans } from '#shared/utils/abilities'
import { listLoans } from '../../../../services/lending'

const query = paginationQuery.extend({
  /** `mine` (default): the caller's loans. `all`: every member's (curators). */
  scope: z.enum(['mine', 'all']).default('mine'),
  /** One member's loans (own, or anyone's for curators). */
  userId: z.coerce.number().int().positive().optional(),
  filter: z.enum(['active', 'overdue', 'returned', 'all']).default('active'),
})

/** Story 4 + 7: my loans, a member's loans, or the library's (overdue) loans. */
export default defineEventHandler(async (event) => {
  const { libraryId, user, access } = await libraryContext(event)
  const q = queryValid(event, query)

  let userId: number | undefined
  if (q.userId !== undefined) {
    await authorize(event, viewMemberLoans, access, q.userId)
    userId = q.userId
  }
  else if (q.scope === 'all') {
    await authorize(event, manageLoans, access)
  }
  else {
    await authorize(event, viewMemberLoans, access, user.id)
    userId = user.id
  }

  const { items, total } = await listLoans(useDb(), libraryId, { userId, filter: q.filter, ...pageWindow(q) })
  return toPage(items, total, q)
})
