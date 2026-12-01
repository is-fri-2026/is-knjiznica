import { listMyLibraries } from '../../services/libraries'

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  return listMyLibraries(useDb(), user.id)
})
