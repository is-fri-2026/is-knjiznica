import { renewLoan } from '#shared/utils/abilities'
import { getLoan, renew } from '../../../../../services/circulation'
import { getLoanDto } from '../../../../../services/lending'

/** Story 6: the borrower (or a curator) renews a loan if the rules allow it. */
export default defineEventHandler(async (event) => {
  const { libraryId, loanId } = routeIds(event, 'loanId')
  const { access } = await requireLibraryAccess(event, libraryId)
  if (!access) throw notFound('Te knjižnice ni.')
  const loan = await getLoan(useDb(), libraryId, loanId)
  await authorize(event, renewLoan, access, loan)
  await renew(useDb(), libraryId, loanId).catch(rethrowDbError)
  return getLoanDto(useDb(), libraryId, loanId)
})
