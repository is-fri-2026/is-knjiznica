import { defineRelations } from 'drizzle-orm'
import * as schema from './schema'

// Relational Queries v2: all relations are declared here.
export const relations = defineRelations(schema, r => ({
  users: {
    memberships: r.many.memberships(),
    loans: r.many.loans({ alias: 'borrower' }),
    reservations: r.many.reservations(),
    notifications: r.many.notifications(),
    pushSubscriptions: r.many.pushSubscriptions(),
  },
  libraries: {
    memberships: r.many.memberships(),
    members: r.many.users({
      from: r.libraries.id.through(r.memberships.libraryId),
      to: r.users.id.through(r.memberships.userId),
    }),
    books: r.many.books(),
    copies: r.many.copies(),
    loans: r.many.loans(),
    reservations: r.many.reservations(),
  },
  memberships: {
    user: r.one.users({ from: r.memberships.userId, to: r.users.id, optional: false }),
    library: r.one.libraries({ from: r.memberships.libraryId, to: r.libraries.id, optional: false }),
  },
  books: {
    library: r.one.libraries({ from: r.books.libraryId, to: r.libraries.id, optional: false }),
    copies: r.many.copies(),
    reservations: r.many.reservations(),
  },
  copies: {
    book: r.one.books({ from: r.copies.bookId, to: r.books.id, optional: false }),
    library: r.one.libraries({ from: r.copies.libraryId, to: r.libraries.id, optional: false }),
    loans: r.many.loans(),
  },
  loans: {
    library: r.one.libraries({ from: r.loans.libraryId, to: r.libraries.id, optional: false }),
    copy: r.one.copies({ from: r.loans.copyId, to: r.copies.id, optional: false }),
    user: r.one.users({ from: r.loans.userId, to: r.users.id, optional: false, alias: 'borrower' }),
    checkedOutByUser: r.one.users({ from: r.loans.checkedOutBy, to: r.users.id, alias: 'checkedOutBy' }),
    returnedToUser: r.one.users({ from: r.loans.returnedTo, to: r.users.id, alias: 'returnedTo' }),
  },
  reservations: {
    library: r.one.libraries({ from: r.reservations.libraryId, to: r.libraries.id, optional: false }),
    book: r.one.books({ from: r.reservations.bookId, to: r.books.id, optional: false }),
    user: r.one.users({ from: r.reservations.userId, to: r.users.id, optional: false }),
    copy: r.one.copies({ from: r.reservations.copyId, to: r.copies.id }),
  },
  notifications: {
    user: r.one.users({ from: r.notifications.userId, to: r.users.id, optional: false }),
    library: r.one.libraries({ from: r.notifications.libraryId, to: r.libraries.id, optional: false }),
    loan: r.one.loans({ from: r.notifications.loanId, to: r.loans.id }),
    reservation: r.one.reservations({ from: r.notifications.reservationId, to: r.reservations.id }),
  },
  pushSubscriptions: {
    user: r.one.users({ from: r.pushSubscriptions.userId, to: r.users.id, optional: false }),
  },
  agentSteps: {
    user: r.one.users({ from: r.agentSteps.userId, to: r.users.id, optional: false }),
    library: r.one.libraries({ from: r.agentSteps.libraryId, to: r.libraries.id }),
  },
}))
