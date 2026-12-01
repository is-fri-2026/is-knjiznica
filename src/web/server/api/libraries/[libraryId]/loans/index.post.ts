import { z } from 'zod'
import { manageLoans } from '#shared/utils/abilities'
import { checkOut } from '../../../../services/circulation'
import { getLoanDto } from '../../../../services/lending'

const body = z.object({
  userId: z.coerce.number().int().positive({ message: 'Izberi člana.' }),
  copyId: z.coerce.number().int().positive().optional(),
  copyLabel: z.string().trim().min(1).max(40).optional(),
}).refine(b => b.copyId !== undefined || b.copyLabel, { message: 'Vpiši oznako izvoda.', path: ['copyLabel'] })

export default defineEventHandler(async (event) => {
  const { libraryId, user, access } = await libraryContext(event)
  await authorize(event, manageLoans, access)
  const loan = await checkOut(useDb(), user.id, libraryId, await readValid(event, body)).catch(rethrowDbError)
  setResponseStatus(event, 201)
  return getLoanDto(useDb(), libraryId, loan.id)
})
