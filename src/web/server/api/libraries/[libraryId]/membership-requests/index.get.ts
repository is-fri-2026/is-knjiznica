import { reviewMembershipRequests } from '#shared/utils/abilities'
import { listMembershipRequests } from '../../../../services/libraries'

export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, reviewMembershipRequests, access)
  return listMembershipRequests(useDb(), libraryId)
})
