import type { H3Event } from 'h3'
import { z } from 'zod'

const id = z.coerce.number().int().positive()

/** `[libraryId]` (+ optional other numeric params) from the route, 400 if malformed. */
export function routeIds<K extends string = never>(event: H3Event, ...keys: K[]): { libraryId: number } & Record<K, number> {
  const shape: Record<string, typeof id> = { libraryId: id }
  for (const k of keys) shape[k] = id
  return paramsValid(event, z.object(shape)) as { libraryId: number } & Record<K, number>
}

/** Same as `requireLibraryAccess`, but loads the library from the route. */
export async function libraryContext(event: H3Event) {
  const { libraryId } = routeIds(event)
  const { user, access } = await requireLibraryAccess(event, libraryId)
  return { libraryId, user, access }
}

/** Optional trimmed text: empty string → null. */
export const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform(v => (v ? v : null))
