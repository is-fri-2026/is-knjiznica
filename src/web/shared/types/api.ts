/** RFC 9457 Problem Details, the body of every API error. */
export interface ProblemDetails {
  type: string
  title: string
  status: number
  detail?: string
  instance?: string
  /** Field path → messages, for validation errors. */
  errors?: Record<string, string[]>
}

/** One page of a paginated collection. */
export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
