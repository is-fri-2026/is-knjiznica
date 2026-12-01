import { reserveBook } from '#shared/utils/abilities'
import { reserve } from '../../../../../services/circulation'
import { iso, isoOrNull } from '../../../../../services/common'

export default defineEventHandler(async (event) => {
  const { libraryId, bookId } = routeIds(event, 'bookId')
  const { user, access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, reserveBook, access)
  const { id, status, copyId, createdAt, readyAt, readyUntil, closedAt } = await reserve(useDb(), user.id, libraryId, bookId).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return {
    id,
    libraryId,
    bookId,
    userId: user.id,
    status,
    copyId,
    createdAt: iso(createdAt),
    readyAt: isoOrNull(readyAt),
    readyUntil: isoOrNull(readyUntil),
    closedAt: isoOrNull(closedAt),
  }
})
