import { listLibraryDirectory } from '../services/library-requests'

export default defineEventHandler(async (event) => {
  const user = await getOptionalAuthUser(event)
  return listLibraryDirectory(useDb(), user?.id ?? null)
})
