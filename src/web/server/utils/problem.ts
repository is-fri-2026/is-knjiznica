import { createError } from 'h3'
import type { ProblemDetails } from '#shared/types/api'

const titles: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Content',
  500: 'Internal Server Error',
}

type ProblemOptions = Partial<Omit<ProblemDetails, 'status'>>

/**
 * Creates an error that the server error handler turns into an
 * `application/problem+json` response. Throw it from handlers and services.
 */
export function problem(status: number, options: ProblemOptions = {}) {
  const title = options.title ?? titles[status] ?? 'Error'
  const body: ProblemDetails = { type: 'about:blank', ...options, title, status }
  return createError({ statusCode: status, statusMessage: title, message: options.detail, data: body })
}

export const badRequest = (detail?: string, errors?: Record<string, string[]>) =>
  problem(400, { title: 'Validation failed', detail, errors })
export const unauthorized = (detail = 'Za to se moraš prijaviti.') => problem(401, { detail })
export const forbidden = (detail = 'Tega ne smeš narediti.') => problem(403, { detail })
export const notFound = (detail = 'Tega ni (več).') => problem(404, { detail })
/** For business-rule violations, e.g. "member already has this book". */
export const conflict = (detail: string, type?: string) => problem(409, { detail, type })
