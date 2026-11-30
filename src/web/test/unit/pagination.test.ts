import { describe, expect, it } from 'vitest'
import { MAX_PAGE_SIZE, paginationQuery } from '#shared/utils/pagination'

describe('paginationQuery', () => {
  it('defaults to the first page of 20', () => {
    expect(paginationQuery.parse({})).toEqual({ page: 1, pageSize: 20 })
  })

  it('coerces query-string numbers', () => {
    expect(paginationQuery.parse({ page: '3', pageSize: '50' })).toEqual({ page: 3, pageSize: 50 })
  })

  it('rejects page 0 and oversized pages', () => {
    expect(paginationQuery.safeParse({ page: '0' }).success).toBe(false)
    expect(paginationQuery.safeParse({ pageSize: String(MAX_PAGE_SIZE + 1) }).success).toBe(false)
  })
})
