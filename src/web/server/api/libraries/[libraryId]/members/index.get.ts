import { viewMembers } from '#shared/utils/abilities'
import { listMembers } from '../../../../services/libraries'

/** Curators: members with role, block status and loan counters. */
export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, viewMembers, access)
  return listMembers(useDb(), libraryId)
})
