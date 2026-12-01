import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { LibraryDetailDto, LibrarySummaryDto, MemberDto, MembershipRequestDto } from '#shared/types/dto'
import type { LibraryAccess } from '#shared/utils/abilities'
import { hasRole, type LibraryRole } from '#shared/utils/roles'
import { libraries, loans, membershipRequests, memberships, reservations, users } from '../db/schema'
import type { LibraryRow, MembershipRow } from '../db/schema'
import { conflict, notFound } from '../utils/problem'
import { type AnyDb, iso, isoOrNull } from './common'
import { lockCirculationLibrary, releaseCopy } from './circulation'

export interface LibraryInput {
  name: string
  slug?: string
  description?: string | null
  loanDays?: number
  maxLoans?: number
  maxRenewals?: number
  holdDays?: number
}

export function slugify(name: string) {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'knjiznica'
}

function summary(row: LibraryRow, m: MembershipRow, counts: Record<string, unknown>): LibrarySummaryDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    loanDays: row.loanDays,
    maxLoans: row.maxLoans,
    maxRenewals: row.maxRenewals,
    holdDays: row.holdDays,
    myMembership: { role: m.role, status: m.status, blockedReason: m.blockedReason, joinedAt: iso(m.joinedAt) },
    bookCount: Number(counts.bookCount ?? 0),
    memberCount: Number(counts.memberCount ?? 0),
    myActiveLoans: Number(counts.myActiveLoans ?? 0),
    myOverdueLoans: Number(counts.myOverdueLoans ?? 0),
    myReadyReservations: Number(counts.myReadyReservations ?? 0),
    pendingRequests: m.status === 'active' && hasRole(m.role, 'curator') ? Number(counts.pendingRequests ?? 0) : 0,
  }
}

const countColumns = (userId: number) => ({
  bookCount: sql<number>`(select count(*)::int from books b where b.library_id = ${libraries.id})`,
  memberCount: sql<number>`(select count(*)::int from memberships x where x.library_id = ${libraries.id})`,
  myActiveLoans: sql<number>`(select count(*)::int from loans l where l.library_id = ${libraries.id} and l.user_id = ${userId} and l.returned_at is null)`,
  myOverdueLoans: sql<number>`(select count(*)::int from loans l where l.library_id = ${libraries.id} and l.user_id = ${userId} and l.returned_at is null and l.due_at < now())`,
  myReadyReservations: sql<number>`(select count(*)::int from reservations r where r.library_id = ${libraries.id} and r.user_id = ${userId} and r.status = 'ready')`,
  pendingRequests: sql<number>`(select count(*)::int from membership_requests mr where mr.library_id = ${libraries.id})`,
})

export async function listMyLibraries(db: AnyDb, userId: number): Promise<LibrarySummaryDto[]> {
  const rows = await db.select({ library: libraries, m: memberships, ...countColumns(userId) })
    .from(memberships).innerJoin(libraries, eq(libraries.id, memberships.libraryId))
    .where(eq(memberships.userId, userId)).orderBy(asc(libraries.name))
  return rows.map(({ library, m, ...c }) => summary(library, m, c))
}

export async function getLibraryDetail(db: AnyDb, libraryId: number, userId: number, access: LibraryAccess): Promise<LibraryDetailDto> {
  const isCurator = hasRole(access.role, 'curator') && access.status === 'active'
  const [row] = await db.select({
    library: libraries,
    m: memberships,
    ...countColumns(userId),
    copyCount: sql<number>`(select count(*)::int from copies c where c.library_id = ${libraries.id} and c.status in ('available','on_loan','on_hold'))`,
    availableCopies: sql<number>`(select count(*)::int from copies c where c.library_id = ${libraries.id} and c.status = 'available')`,
    activeLoans: sql<number>`(select count(*)::int from loans l where l.library_id = ${libraries.id} and l.returned_at is null)`,
    overdueLoans: sql<number>`(select count(*)::int from loans l where l.library_id = ${libraries.id} and l.returned_at is null and l.due_at < now())`,
    waitingReservations: sql<number>`(select count(*)::int from reservations r where r.library_id = ${libraries.id} and r.status = 'waiting')`,
  }).from(libraries)
    .innerJoin(memberships, and(eq(memberships.libraryId, libraries.id), eq(memberships.userId, userId)))
    .where(eq(libraries.id, libraryId)).limit(1)
  if (!row) throw notFound('Te knjižnice ni.')
  const { library, m, copyCount, availableCopies, activeLoans, overdueLoans, waitingReservations, ...c } = row
  return {
    ...summary(library, m, c),
    copyCount: Number(copyCount),
    availableCopies: Number(availableCopies),
    activeLoans: isCurator ? Number(activeLoans) : null,
    overdueLoans: isCurator ? Number(overdueLoans) : null,
    waitingReservations: isCurator ? Number(waitingReservations) : null,
  }
}

/** Insert the library and its first admin together so the deferred trigger sees both. */
export async function createLibrary(db: AnyDb, userId: number, input: LibraryInput) {
  const { slug, ...rest } = input
  return db.transaction(async (tx) => {
    let candidate = slug || slugify(input.name)
    if (!slug) {
      for (let i = 2; (await tx.$count(libraries, eq(libraries.slug, candidate))) > 0; i++) candidate = `${slugify(input.name)}-${i}`
    }
    const [library] = await tx.insert(libraries).values({ ...rest, slug: candidate }).returning()
    await tx.insert(memberships).values({ userId, libraryId: library!.id, role: 'admin' })
    return library!
  })
}

export async function updateLibrary(db: AnyDb, libraryId: number, input: Partial<LibraryInput>) {
  const [library] = await db.update(libraries).set(input).where(eq(libraries.id, libraryId)).returning()
  if (!library) throw notFound('Te knjižnice ni.')
  return library
}

export async function deleteLibrary(db: AnyDb, libraryId: number) {
  await db.delete(libraries).where(eq(libraries.id, libraryId))
}

export async function listMembers(db: AnyDb, libraryId: number): Promise<MemberDto[]> {
  const rows = await db.select({
    m: memberships,
    name: users.name,
    email: users.email,
    activeLoans: sql<number>`(select count(*)::int from loans l where l.library_id = ${libraryId} and l.user_id = ${users.id} and l.returned_at is null)`,
    overdueLoans: sql<number>`(select count(*)::int from loans l where l.library_id = ${libraryId} and l.user_id = ${users.id} and l.returned_at is null and l.due_at < now())`,
  }).from(memberships).innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.libraryId, libraryId))
    .orderBy(sql`case ${memberships.role} when 'admin' then 0 when 'curator' then 1 else 2 end`, asc(users.name))
  return rows.map(({ m, name, email, activeLoans, overdueLoans }) => ({
    userId: m.userId,
    name,
    email,
    role: m.role,
    status: m.status,
    blockedReason: m.blockedReason,
    blockedAt: isoOrNull(m.blockedAt),
    joinedAt: iso(m.joinedAt),
    activeLoans: Number(activeLoans),
    overdueLoans: Number(overdueLoans),
  }))
}

export async function getMembership(db: AnyDb, libraryId: number, userId: number) {
  const [m] = await db.select().from(memberships)
    .where(and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId))).limit(1)
  if (!m) throw notFound('Ta oseba ni članica te knjižnice.')
  return m
}

export async function addMember(db: AnyDb, libraryId: number, email: string, role: LibraryRole) {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email.trim().toLowerCase())).limit(1)
  if (!user) throw notFound('Uporabnika s tem e-naslovom ni. Naj se najprej registrira v Shelfie.')
  const existing = await db.$count(memberships, and(eq(memberships.libraryId, libraryId), eq(memberships.userId, user.id)))
  if (existing) throw conflict('Ta oseba je že članica knjižnice.')
  await db.insert(memberships).values({ libraryId, userId: user.id, role })
  return user.id
}

export async function changeRole(db: AnyDb, libraryId: number, userId: number, role: LibraryRole) {
  await db.update(memberships).set({ role })
    .where(and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId)))
}

export async function setBlocked(db: AnyDb, libraryId: number, userId: number, blocked: boolean, reason?: string | null) {
  await db.transaction(async (tx) => {
    await lockCirculationLibrary(tx, libraryId)
    await tx.update(memberships)
      .set(blocked
        ? { status: 'blocked', blockedAt: new Date(), blockedReason: reason?.trim() || null }
        : { status: 'active', blockedAt: null, blockedReason: null })
      .where(and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId)))
  })
}

/** Remove a member (admin) or leave (self). Refused while they still hold books. */
export async function removeMember(db: AnyDb, libraryId: number, userId: number) {
  await db.transaction(async (tx) => {
    const library = await lockCirculationLibrary(tx, libraryId)
    const active = await tx.$count(loans, and(eq(loans.libraryId, libraryId), eq(loans.userId, userId), isNull(loans.returnedAt)))
    if (active > 0) throw conflict('Član ima še izposojene knjige; najprej jih mora vrniti.')
    const open = await tx.update(reservations).set({ status: 'cancelled', closedAt: new Date() })
      .where(and(eq(reservations.libraryId, libraryId), eq(reservations.userId, userId), inArray(reservations.status, ['waiting', 'ready'])))
      .returning({ copyId: reservations.copyId })
    for (const r of open) if (r.copyId) await releaseCopy(tx, library, r.copyId)
    await tx.delete(memberships).where(and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId)))
  })
}

export async function requestMembership(db: AnyDb, libraryId: number, userId: number) {
  const [library] = await db.select({ id: libraries.id }).from(libraries).where(eq(libraries.id, libraryId)).limit(1)
  if (!library) throw notFound('Te knjižnice ni.')
  const member = await db.$count(memberships, and(eq(memberships.libraryId, libraryId), eq(memberships.userId, userId)))
  if (member) throw conflict('Že si član te knjižnice.')
  const [row] = await db.insert(membershipRequests).values({ libraryId, userId }).onConflictDoNothing().returning()
  if (!row) throw conflict('Prošnjo za članstvo si že poslal; počakaj na skrbnika.')
  return { libraryId, userId, requestedAt: iso(row.requestedAt) }
}

export async function hasMembershipRequest(db: AnyDb, libraryId: number, userId: number) {
  return (await db.$count(membershipRequests, and(eq(membershipRequests.libraryId, libraryId), eq(membershipRequests.userId, userId)))) > 0
}

export async function listMembershipRequests(db: AnyDb, libraryId: number): Promise<MembershipRequestDto[]> {
  const rows = await db.select({ r: membershipRequests, name: users.name, email: users.email })
    .from(membershipRequests).innerJoin(users, eq(users.id, membershipRequests.userId))
    .where(eq(membershipRequests.libraryId, libraryId)).orderBy(asc(membershipRequests.requestedAt), asc(users.name))
  return rows.map(({ r, name, email }) => ({ userId: r.userId, name, email, requestedAt: iso(r.requestedAt) }))
}

export async function approveMembershipRequest(db: AnyDb, libraryId: number, userId: number) {
  return db.transaction(async (tx) => {
    const [request] = await tx.delete(membershipRequests)
      .where(and(eq(membershipRequests.libraryId, libraryId), eq(membershipRequests.userId, userId))).returning()
    if (!request) throw notFound('Te prošnje za članstvo ni (več).')
    await tx.insert(memberships).values({ libraryId, userId, role: 'member' }).onConflictDoNothing()
    return { userId }
  })
}

export async function deleteMembershipRequest(db: AnyDb, libraryId: number, userId: number) {
  const [request] = await db.delete(membershipRequests)
    .where(and(eq(membershipRequests.libraryId, libraryId), eq(membershipRequests.userId, userId))).returning()
  if (!request) throw notFound('Te prošnje za članstvo ni (več).')
}
