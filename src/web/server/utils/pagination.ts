import type { Page } from '#shared/types/api'
import type { PaginationQuery } from '#shared/utils/pagination'

/** `limit`/`offset` for a Drizzle query. */
export function pageWindow({ page, pageSize }: PaginationQuery) {
  return { limit: pageSize, offset: (page - 1) * pageSize }
}

export function toPage<T>(items: T[], total: number, { page, pageSize }: PaginationQuery): Page<T> {
  return { items, total, page, pageSize }
}
