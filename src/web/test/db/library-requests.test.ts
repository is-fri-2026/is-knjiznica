import { beforeAll, describe, expect, it } from 'vitest'
import type { AnyDb } from '../../server/services/common'
import { listMyLibraries, requestMembership } from '../../server/services/libraries'
import {
  approveLibraryRequest,
  isSiteAdmin,
  listLibraryDirectory,
  listLibraryRequests,
  rejectLibraryRequest,
  submitLibraryRequest,
  withdrawLibraryRequest,
} from '../../server/services/library-requests'
import { createSeededTestDb, pgError } from './setup'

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

const proposal = { name: 'Bralni krožek FRI', description: 'Polica v sobi 3.05.', reason: 'Za člane krožka, okoli 40 knjig.', loanDays: 14 }

describe('proposing a new library', () => {
  it('knows who runs the site', async () => {
    expect(await isSiteAdmin(db, t.users.ana.id)).toBe(true)
    expect(await isSiteAdmin(db, t.users.cene.id)).toBe(false)
  })

  it('records a waiting proposal and allows only one open proposal per person', async () => {
    const request = await submitLibraryRequest(db, t.users.cene.id, proposal)
    expect(request).toMatchObject({ name: proposal.name, status: 'pending', loanDays: 14, maxLoans: 3, libraryId: null })
    expect(request.requestedBy.email).toBe('cene@shelfie.test')
    expect(await status(submitLibraryRequest(db, t.users.cene.id, proposal))).toBe(409)
    // The partial unique index backs the service check.
    const e = await pgError(db.execute(`insert into library_requests (user_id, name, reason) values (${t.users.cene.id}, 'X', 'Y')`))
    expect(e.constraint).toBe('library_requests_one_pending_per_user')
  })

  it('shows a requester only their own proposals and the site admin all of them', async () => {
    await submitLibraryRequest(db, t.users.eva.id, { name: 'Šahovska polica', reason: 'Šahovski klub.' })
    expect((await listLibraryRequests(db, { userId: t.users.cene.id })).map(r => r.requestedBy.id)).toEqual([t.users.cene.id])
    expect(await listLibraryRequests(db, { status: 'pending' })).toHaveLength(2)
  })

  it('does not create the library until it is approved', async () => {
    expect((await listMyLibraries(db, t.users.cene.id)).some(l => l.name === proposal.name)).toBe(false)
  })

  it('creates the library on approval with the requester as admin and the proposed rules', async () => {
    const [request] = await listLibraryRequests(db, { userId: t.users.cene.id })
    const library = await approveLibraryRequest(db, request!.id, t.users.ana.id)
    const mine = (await listMyLibraries(db, t.users.cene.id)).find(l => l.id === library.id)
    expect(mine?.myMembership.role).toBe('admin')
    expect(mine?.loanDays).toBe(14)
    expect(mine?.slug).toBe('bralni-krozek-fri')
    const [after] = await listLibraryRequests(db, { userId: t.users.cene.id })
    expect(after).toMatchObject({ status: 'approved', libraryId: library.id })
    expect(after!.reviewedAt).not.toBeNull()
    expect(await status(approveLibraryRequest(db, request!.id, t.users.ana.id))).toBe(409)
    expect(await status(rejectLibraryRequest(db, request!.id, t.users.ana.id))).toBe(409)
  })

  it('keeps a rejected proposal with the note and lets the person propose again', async () => {
    const [request] = await listLibraryRequests(db, { userId: t.users.eva.id })
    await rejectLibraryRequest(db, request!.id, t.users.ana.id, '  Že obstaja podobna knjižnica.  ')
    const [after] = await listLibraryRequests(db, { userId: t.users.eva.id })
    expect(after).toMatchObject({ status: 'rejected', decisionNote: 'Že obstaja podobna knjižnica.', libraryId: null })
    const again = await submitLibraryRequest(db, t.users.eva.id, { name: 'Šahovska polica 2', reason: 'Drugič.' })
    expect(again.status).toBe('pending')
  })

  it('lets only the requester withdraw, and only while it waits', async () => {
    const [waiting] = await listLibraryRequests(db, { userId: t.users.eva.id, status: 'pending' })
    expect(await status(withdrawLibraryRequest(db, waiting!.id, t.users.cene.id))).toBe(404)
    await withdrawLibraryRequest(db, waiting!.id, t.users.eva.id)
    expect(await listLibraryRequests(db, { userId: t.users.eva.id, status: 'pending' })).toHaveLength(0)
    const [approved] = await listLibraryRequests(db, { userId: t.users.cene.id, status: 'approved' })
    expect(await status(withdrawLibraryRequest(db, approved!.id, t.users.cene.id))).toBe(409)
    expect(await status(withdrawLibraryRequest(db, 999_999, t.users.cene.id))).toBe(404)
  })
})

describe('library directory', () => {
  it('lists every library for a visitor without membership details', async () => {
    const entries = await listLibraryDirectory(db, null)
    expect(entries.length).toBeGreaterThanOrEqual(3)
    expect(entries.every(e => e.myMembership === null && !e.requested)).toBe(true)
    const dom = entries.find(e => e.id === t.libraries.dom.id)!
    expect(dom.bookCount).toBeGreaterThan(0)
    expect(dom.memberCount).toBeGreaterThan(0)
  })

  it('fills in the caller\'s membership and a waiting join request', async () => {
    await requestMembership(db, t.libraries.klub.id, t.users.ana.id)
    const entries = await listLibraryDirectory(db, t.users.ana.id)
    expect(entries.find(e => e.id === t.libraries.dom.id)?.myMembership).toEqual({ role: 'admin', status: 'active' })
    expect(entries.find(e => e.id === t.libraries.klub.id)).toMatchObject({ myMembership: null, requested: true })
  })
})
