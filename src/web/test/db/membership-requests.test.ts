import { beforeAll, describe, expect, it } from 'vitest'
import type { AnyDb } from '../../server/services/common'
import { approveMembershipRequest, deleteMembershipRequest, hasMembershipRequest, listMembershipRequests, listMyLibraries, requestMembership } from '../../server/services/libraries'
import { getBookDetail } from '../../server/services/catalog'
import { createSeededTestDb } from './setup'

type Seeded = Awaited<ReturnType<typeof createSeededTestDb>>
let t: Seeded
let db: AnyDb

beforeAll(async () => {
  t = await createSeededTestDb()
  db = t.db as unknown as AnyDb
}, 60_000)

async function status(promise: Promise<unknown>) {
  try {
    await promise
  }
  catch (e) {
    return (e as { statusCode?: number }).statusCode
  }
  return 200
}

describe('asking to join a library', () => {
  it('tells a non-member on a book page that membership is needed', async () => {
    const book = t.books.find(b => b.libraryId === t.libraries.klub.id)!
    const detail = await getBookDetail(db, t.libraries.klub.id, book.id, t.users.cene.id, null)
    expect(detail.membership).toBeNull()
    expect(detail.reserveBlockedReason).toBe('Za izposojo in rezervacijo moraš biti član te knjižnice.')
  })

  it('records one request and shows it as waiting', async () => {
    await requestMembership(db, t.libraries.klub.id, t.users.cene.id)
    expect(await hasMembershipRequest(db, t.libraries.klub.id, t.users.cene.id)).toBe(true)
    expect(await status(requestMembership(db, t.libraries.klub.id, t.users.cene.id))).toBe(409)
    const book = t.books.find(b => b.libraryId === t.libraries.klub.id)!
    expect((await getBookDetail(db, t.libraries.klub.id, book.id, t.users.cene.id, null, true)).membership).toBe('requested')
  })

  it('refuses a request from someone who is already a member, and for a missing library', async () => {
    expect(await status(requestMembership(db, t.libraries.dom.id, t.users.cene.id))).toBe(409)
    expect(await status(requestMembership(db, 999_999, t.users.cene.id))).toBe(404)
  })

  it('lists waiting requests with the name and e-mail, and counts them for curators only', async () => {
    const requests = await listMembershipRequests(db, t.libraries.klub.id)
    expect(requests.map(r => r.userId)).toEqual([t.users.cene.id])
    expect(requests[0]!.email).toBe('cene@shelfie.test')
    const evasKlub = (await listMyLibraries(db, t.users.eva.id)).find(l => l.id === t.libraries.klub.id)!
    expect(evasKlub.pendingRequests).toBe(1)
    const cenesDom = (await listMyLibraries(db, t.users.cene.id)).find(l => l.id === t.libraries.dom.id)!
    expect(cenesDom.pendingRequests).toBe(0)
  })

  it('turns an approved request into a plain membership and removes the request', async () => {
    await approveMembershipRequest(db, t.libraries.klub.id, t.users.cene.id)
    expect(await hasMembershipRequest(db, t.libraries.klub.id, t.users.cene.id)).toBe(false)
    const klub = (await listMyLibraries(db, t.users.cene.id)).find(l => l.id === t.libraries.klub.id)
    expect(klub?.myMembership.role).toBe('member')
    expect(klub?.myMembership.status).toBe('active')
    expect(await status(approveMembershipRequest(db, t.libraries.klub.id, t.users.cene.id))).toBe(404)
  })

  it('deletes a declined or withdrawn request', async () => {
    await requestMembership(db, t.libraries.klub.id, t.users.ana.id)
    await deleteMembershipRequest(db, t.libraries.klub.id, t.users.ana.id)
    expect(await hasMembershipRequest(db, t.libraries.klub.id, t.users.ana.id)).toBe(false)
    expect(await status(deleteMembershipRequest(db, t.libraries.klub.id, t.users.ana.id))).toBe(404)
  })
})
