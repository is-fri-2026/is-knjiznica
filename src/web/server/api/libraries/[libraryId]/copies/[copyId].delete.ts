import { manageCollection } from '#shared/utils/abilities'
import { deleteCopy } from '../../../../services/catalog'

export default defineEventHandler(async (event) => {
  const { libraryId, copyId } = routeIds(event, 'copyId')
  const { access } = await requireLibraryAccess(event, libraryId)
  await authorize(event, manageCollection, access)
  await deleteCopy(useDb(), libraryId, copyId).catch(rethrowDbError)
  setResponseStatus(event, 204)
  return null
})
