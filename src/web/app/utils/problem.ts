import type { FormError } from '@nuxt/ui'
import type { ProblemDetails } from '#shared/types/api'

/** The Problem Details body of a failed `$fetch`/`useFetch` call, if there is one. */
export function getProblem(error: unknown): ProblemDetails | undefined {
  const data = (error as { data?: unknown } | null)?.data
  if (data && typeof data === 'object' && 'status' in data && 'title' in data) return data as ProblemDetails
}

/** A user-facing message for any API error. */
export function problemMessage(error: unknown, fallback = 'Prišlo je do napake. Poskusi znova.'): string {
  const problem = getProblem(error)
  return problem?.detail ?? problem?.title ?? fallback
}

/** Field errors for `<UForm>`: `formRef.value?.setErrors(toFormErrors(error))`. */
export function toFormErrors(error: unknown): FormError[] {
  const errors = getProblem(error)?.errors ?? {}
  return Object.entries(errors).flatMap(([name, messages]) => messages.map(message => ({ name, message })))
}
