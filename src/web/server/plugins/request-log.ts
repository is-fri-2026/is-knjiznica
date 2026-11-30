import { randomUUID } from 'node:crypto'

/** Gives every request a correlation ID (X-Request-Id) and logs API requests as JSON. */
export default defineNitroPlugin((nitro) => {
  const started = new WeakMap<object, number>()

  nitro.hooks.hook('request', (event) => {
    const incoming = getRequestHeader(event, 'x-request-id')
    const requestId = incoming && /^[\w-]{1,64}$/.test(incoming) ? incoming : randomUUID()
    event.context.requestId = requestId
    setResponseHeader(event, 'X-Request-Id', requestId)
    started.set(event, performance.now())
  })

  nitro.hooks.hook('afterResponse', (event) => {
    if (!event.path.startsWith('/api/')) return
    const start = started.get(event)
    logger.info('request', {
      requestId: event.context.requestId,
      method: event.method,
      path: event.path,
      status: getResponseStatus(event),
      durationMs: start ? Math.round(performance.now() - start) : undefined,
      userId: event.context.authUser?.id,
    })
  })
})
