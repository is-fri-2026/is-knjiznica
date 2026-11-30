import { cancelReservation as canCancel } from '#shared/utils/abilities'
import { cancelReservation, getReservation } from '../../../../services/circulation'

/** Story 5: leave the queue (own, or any for curators); a held copy goes to the next member. */
export default defineEventHandler(async (event) => {
  const { libraryId, reservationId } = routeIds(event, 'reservationId')
  const { access } = await requireLibraryAccess(event, libraryId)
  if (!access) throw notFound('Te knjižnice ni.')
  const reservation = await getReservation(useDb(), libraryId, reservationId)
  await authorize(event, canCancel, access, reservation)
  await cancelReservation(useDb(), libraryId, reservationId).catch(rethrowDbError)
  setResponseStatus(event, 204)
  return null
})
