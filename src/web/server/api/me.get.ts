import { listMyLibraries } from '../services/libraries'
import { countPendingLibraryRequests, isSiteAdmin } from '../services/library-requests'

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const db = useDb()
  const [siteAdmin, libraries] = await Promise.all([isSiteAdmin(db, user.id), listMyLibraries(db, user.id)])
  const pendingLibraryRequests = siteAdmin ? await countPendingLibraryRequests(db) : 0
  return { user: { ...user, siteAdmin }, libraries, pendingLibraryRequests }
})
