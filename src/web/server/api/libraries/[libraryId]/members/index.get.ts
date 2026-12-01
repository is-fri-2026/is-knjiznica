import { viewMembers } from '#shared/utils/abilities'
import { listMembers } from '../../../../services/libraries'

export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, viewMembers, access)
  return listMembers(useDb(), libraryId)
})
