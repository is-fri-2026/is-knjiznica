import { z } from 'zod'

export const MAX_PAGE_SIZE = 100

/** `?page=&pageSize=` query, used by every paginated collection endpoint. */
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
})

export type PaginationQuery = z.infer<typeof paginationQuery>
