import { z } from 'zod'
import { isSiteAdmin, listLibraryRequests } from '../../services/library-requests'

const query = z.object({
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  mine: z.enum(['true', 'false']).optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const { status, mine } = queryValid(event, query)
  const all = mine !== 'true' && await isSiteAdmin(useDb(), user.id)
  return listLibraryRequests(useDb(), { userId: all ? undefined : user.id, status })
})
