import { describe, expect, it } from 'vitest'
import { hasRole } from '#shared/utils/roles'

describe('hasRole', () => {
  it('lets higher roles do what lower roles can', () => {
    expect(hasRole('admin', 'curator')).toBe(true)
    expect(hasRole('curator', 'member')).toBe(true)
    expect(hasRole('member', 'member')).toBe(true)
  })

  it('denies lower roles and non-members', () => {
    expect(hasRole('member', 'curator')).toBe(false)
    expect(hasRole('curator', 'admin')).toBe(false)
    expect(hasRole(null, 'member')).toBe(false)
    expect(hasRole(undefined, 'member')).toBe(false)
  })
})
