import { z } from 'zod'
import type { CheckInResultDto } from '#shared/types/dto'
import { manageLoans } from '#shared/utils/abilities'
import { checkIn, findActiveLoanByLabel } from '../../../../services/circulation'
import { getLoanDto } from '../../../../services/lending'

const body = z.object({
  loanId: z.coerce.number().int().positive().optional(),
  copyLabel: z.string().trim().min(1).max(40).optional(),
}).refine(b => b.loanId !== undefined || b.copyLabel, { message: 'Vpiši oznako izvoda.', path: ['copyLabel'] })

/** Story 3: take a copy back by its sticker label (or loan id); it goes to the queue or the shelf. */
export default defineEventHandler(async (event): Promise<CheckInResultDto> => {
  const { libraryId, user, access } = await libraryContext(event)
  await authorize(event, manageLoans, access)
  const input = await readValid(event, body)
  const loanId = input.loanId ?? await findActiveLoanByLabel(useDb(), libraryId, input.copyLabel!)
  const { heldFor } = await checkIn(useDb(), user.id, libraryId, loanId).catch(rethrowDbError)
  return {
    loan: await getLoanDto(useDb(), libraryId, loanId),
    heldFor: heldFor ? { userId: heldFor.userId, userName: heldFor.userName, readyUntil: heldFor.readyUntil.toISOString() } : null,
  }
})
