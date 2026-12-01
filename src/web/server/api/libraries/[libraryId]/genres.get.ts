import { listPublicGenres } from '../../../services/my-libraries'

export default defineEventHandler((event) => {
  const { libraryId } = routeIds(event)
  return listPublicGenres(useDb(), libraryId)
})
