import { listMyLibraries } from '../services/libraries'

/** The caller and the libraries they belong to. */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  return { user, libraries: await listMyLibraries(useDb(), user.id) }
})
