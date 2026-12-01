import { searchCatalog } from '../../../../services/my-libraries'

export default defineEventHandler(async (event) => {
  const { libraryId } = routeIds(event)
  const user = await getOptionalAuthUser(event)
  const q = queryValid(event, bookSearchQuery)
  const { items, total } = await searchCatalog(useDb(), user?.id ?? null, { ...q, libraryId, ...pageWindow(q) })
  return toPage(items, total, q)
})
