import { viewCatalog } from '#shared/utils/abilities'
import { listGenres } from '../../../services/catalog'

/** Genres in the catalogue with the number of titles. */
export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, viewCatalog, access)
  return listGenres(useDb(), libraryId)
})
