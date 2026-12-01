import type { H3Event } from 'h3'
import type { z } from 'zod'

function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input)
  if (result.success) return result.data

  const errors: Record<string, string[]> = {}
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_'
    ;(errors[key] ??= []).push(issue.message)
  }
  throw badRequest('One or more fields are invalid.', errors)
}

export async function readValid<S extends z.ZodType>(event: H3Event, schema: S) {
  return parseOrThrow(schema, await readBody(event).catch(() => undefined))
}

export function queryValid<S extends z.ZodType>(event: H3Event, schema: S) {
  return parseOrThrow(schema, getQuery(event))
}

export function paramsValid<S extends z.ZodType>(event: H3Event, schema: S) {
  return parseOrThrow(schema, getRouterParams(event, { decode: true }))
}
