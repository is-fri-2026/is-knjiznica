import type { User } from '#auth-utils'
import { describe, expect, it } from 'vitest'
import { allows, authorize } from 'nuxt-authorization/utils'
import {
  blockMember,
  cancelReservation,
  createLibrary,
  deleteLibrary,
  leaveLibrary,
  manageCollection,
  manageLibrary,
  manageLoans,
  manageMembers,
  renewLoan,
  reserveBook,
  viewCatalog,
  viewMemberLoans,
  viewMembers,
} from '#shared/utils/abilities'

const alice: User = { id: 1, email: 'alice@example.com', name: 'Alice' }
const member = { role: 'member' as const, status: 'active' as const }
const blocked = { role: 'member' as const, status: 'blocked' as const }
const curator = { role: 'curator' as const, status: 'active' as const }
const blockedCurator = { role: 'curator' as const, status: 'blocked' as const }
const admin = { role: 'admin' as const, status: 'active' as const }

describe('library abilities', () => {
  it('denies guests', async () => {
    expect(await allows(viewCatalog, null, member)).toBe(false)
    expect(await allows(createLibrary, null)).toBe(false)
  })

  it('lets any signed-in user create a library', async () => {
    expect(await allows(createLibrary, alice)).toBe(true)
  })

  it('answers non-members with 404 so the library stays hidden', async () => {
    await expect(authorize(viewCatalog, alice, null)).rejects.toMatchObject({ statusCode: 404 })
    await expect(authorize(manageLibrary, alice, null)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('answers members without the role with 403', async () => {
    await expect(authorize(manageCollection, alice, member)).rejects.toMatchObject({ statusCode: 403 })
  })

  it('follows the role hierarchy', async () => {
    for (const ability of [manageCollection, manageLoans, viewMembers]) {
      expect(await allows(ability, alice, member)).toBe(false)
      expect(await allows(ability, alice, curator)).toBe(true)
      expect(await allows(ability, alice, admin)).toBe(true)
    }
    for (const ability of [manageLibrary, manageMembers, deleteLibrary]) {
      expect(await allows(ability, alice, curator)).toBe(false)
      expect(await allows(ability, alice, admin)).toBe(true)
    }
  })

  it('lets members see and renew only their own loans', async () => {
    expect(await allows(viewMemberLoans, alice, member, alice.id)).toBe(true)
    expect(await allows(viewMemberLoans, alice, member, 2)).toBe(false)
    expect(await allows(renewLoan, alice, member, { userId: alice.id })).toBe(true)
    expect(await allows(renewLoan, alice, member, { userId: 2 })).toBe(false)
    expect(await allows(cancelReservation, alice, member, { userId: 2 })).toBe(false)
  })

  it('lets curators act on anyone\'s loans', async () => {
    expect(await allows(viewMemberLoans, alice, curator, 2)).toBe(true)
    expect(await allows(renewLoan, alice, curator, { userId: 2 })).toBe(true)
    expect(await allows(cancelReservation, alice, curator, { userId: 2 })).toBe(true)
  })
})

describe('blocked members', () => {
  it('keep read access to the catalogue and their own loans', async () => {
    expect(await allows(viewCatalog, alice, blocked)).toBe(true)
    expect(await allows(viewMemberLoans, alice, blocked, alice.id)).toBe(true)
    expect(await allows(cancelReservation, alice, blocked, { userId: alice.id })).toBe(true)
  })

  it('cannot reserve, renew or leave', async () => {
    await expect(authorize(reserveBook, alice, blocked)).rejects.toMatchObject({ statusCode: 403 })
    expect(await allows(renewLoan, alice, blocked, { userId: alice.id })).toBe(false)
    expect(await allows(leaveLibrary, alice, blocked)).toBe(false)
  })

  it('lose their curator powers while blocked', async () => {
    expect(await allows(manageLoans, alice, blockedCurator)).toBe(false)
    expect(await allows(viewMemberLoans, alice, blockedCurator, 2)).toBe(false)
  })
})

describe('blockMember', () => {
  it('lets curators block plain members only', async () => {
    expect(await allows(blockMember, alice, curator, { userId: 2, role: 'member' })).toBe(true)
    expect(await allows(blockMember, alice, curator, { userId: 2, role: 'curator' })).toBe(false)
    expect(await allows(blockMember, alice, curator, { userId: 2, role: 'admin' })).toBe(false)
  })

  it('lets admins block anyone but themself', async () => {
    expect(await allows(blockMember, alice, admin, { userId: 2, role: 'curator' })).toBe(true)
    expect(await allows(blockMember, alice, admin, { userId: 2, role: 'admin' })).toBe(true)
    await expect(authorize(blockMember, alice, admin, { userId: alice.id, role: 'admin' })).rejects.toMatchObject({ statusCode: 403 })
  })

  it('is not available to members', async () => {
    expect(await allows(blockMember, alice, member, { userId: 2, role: 'member' })).toBe(false)
  })
})
