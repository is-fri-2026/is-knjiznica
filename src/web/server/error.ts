import type { ProblemDetails } from '#shared/types/api'

/**
 * Renders every error under /api as RFC 9457 Problem Details.
 * Never leaks stack traces or database errors; unknown errors become a plain 500.
 * Other paths return without responding, so Nuxt's own error page handles them.
 */
export default defineNitroErrorHandler((error, event) => {
  if (!event.path.startsWith('/api/')) return

  const status = error.statusCode || 500
  const fromProblem = (error.data as ProblemDetails | undefined)?.status ? (error.data as ProblemDetails) : undefined

  const body: ProblemDetails = fromProblem ?? {
    type: 'about:blank',
    title: status >= 500 ? 'Internal Server Error' : error.statusMessage || 'Error',
    status,
    ...(status < 500 && error.message ? { detail: error.message } : {}),
  }
  body.instance = event.path

  const fields = { requestId: event.context.requestId, method: event.method, path: event.path, status }
  if (status >= 500) {
    logger.error('Unhandled error', {
      ...fields,
      error: error.cause instanceof Error ? error.cause.message : error.message,
      stack: error.cause instanceof Error ? error.cause.stack : error.stack,
    })
  }
  else {
    // Error responses skip the afterResponse hook, so they are logged here.
    logger.info('request', { ...fields, userId: event.context.authUser?.id })
  }

  setResponseHeader(event, 'Content-Type', 'application/problem+json')
  setResponseStatus(event, status)
  return send(event, JSON.stringify(body))
})
