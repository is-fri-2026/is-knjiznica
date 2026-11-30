import { listMyLibraries } from '../../services/libraries'

/** Libraries the caller belongs to. */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  return listMyLibraries(useDb(), user.id)
})
