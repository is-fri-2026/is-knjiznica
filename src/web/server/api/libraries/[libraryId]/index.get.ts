import { viewLibrary } from '#shared/utils/abilities'
import { expireHolds } from '../../../services/circulation'
import { getLibraryDetail } from '../../../services/libraries'

/** The library, its rules, counters and the caller's membership. */
export default defineEventHandler(async (event) => {
  const { libraryId, user, access } = await libraryContext(event)
  await authorize(event, viewLibrary, access)
  await expireHolds(useDb(), libraryId)
  return getLibraryDetail(useDb(), libraryId, user.id, access!)
})
