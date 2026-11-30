import { sql } from 'drizzle-orm'

/** Readiness: the database is reachable. */
export default defineEventHandler(async (event) => {
  try {
    await useDb().execute(sql`select 1`)
    return { status: 'ok' }
  }
  catch (error) {
    logger.error('Readiness check failed', { requestId: event.context.requestId, error: (error as Error).message })
    setResponseStatus(event, 503)
    return { status: 'unavailable' }
  }
})
