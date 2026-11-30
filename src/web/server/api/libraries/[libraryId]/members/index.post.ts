import { z } from 'zod'
import { manageMembers } from '#shared/utils/abilities'
import { libraryRoles } from '#shared/utils/roles'
import { addMember } from '../../../../services/libraries'

const body = z.object({
  email: z.email('Vpiši veljaven e-naslov.'),
  role: z.enum(libraryRoles).default('member'),
})

/** Story 8: admin adds an existing account to the library. */
export default defineEventHandler(async (event) => {
  const { libraryId, access } = await libraryContext(event)
  await authorize(event, manageMembers, access)
  const input = await readValid(event, body)
  const userId = await addMember(useDb(), libraryId, input.email, input.role).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return { userId }
})
