import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTableCreator,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { libraryRoles } from '../../shared/utils/roles'

const pgTable = pgTableCreator(name => name, 'snake_case')

// See docs/data-model.md and the triggers in migrations/*_rules/migration.sql.

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow()
const updatedAt = () => timestamp({ withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date())

export const libraryRole = pgEnum('library_role', libraryRoles)
export const membershipStatus = pgEnum('membership_status', ['active', 'blocked'])
export const copyStatus = pgEnum('copy_status', ['available', 'on_loan', 'on_hold', 'lost', 'withdrawn'])
export const reservationStatus = pgEnum('reservation_status', ['waiting', 'ready', 'fulfilled', 'cancelled', 'expired'])
export const notificationKind = pgEnum('notification_kind', ['reservation_ready', 'reservation_expired', 'loan_due_soon', 'loan_overdue'])
export const agentStepKind = pgEnum('agent_step_kind', ['user_message', 'model_message', 'tool_call', 'plan'])
export const libraryRequestStatus = pgEnum('library_request_status', ['pending', 'approved', 'rejected'])
export const agentStepStatus = pgEnum('agent_step_status', ['ok', 'failed', 'pending_confirmation', 'confirmed', 'rejected'])

export const users = pgTable('users', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  /** Always stored lower-case, so the unique constraint is case-insensitive. */
  email: text().notNull().unique(),
  name: text().notNull(),
  passwordHash: text().notNull(),
  /** Site admins review new library proposals across Shelfie. */
  isSiteAdmin: boolean().notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, t => [
  check('users_email_lower', sql`${t.email} = lower(${t.email})`),
  check('users_name_not_blank', sql`length(trim(${t.name})) > 0`),
])

export const libraries = pgTable('libraries', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  description: text(),
  loanDays: integer().notNull().default(21),
  maxLoans: integer().notNull().default(3),
  maxRenewals: integer().notNull().default(2),
  holdDays: integer().notNull().default(3),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, t => [
  check('libraries_slug_format', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
  check('libraries_name_not_blank', sql`length(trim(${t.name})) > 0`),
  check('libraries_loan_days_positive', sql`${t.loanDays} > 0`),
  check('libraries_max_loans_positive', sql`${t.maxLoans} > 0`),
  check('libraries_max_renewals_non_negative', sql`${t.maxRenewals} >= 0`),
  check('libraries_hold_days_positive', sql`${t.holdDays} > 0`),
])

/** The database enforces at least one active admin per library. */
export const memberships = pgTable('memberships', {
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  libraryId: integer().notNull().references(() => libraries.id, { onDelete: 'cascade' }),
  role: libraryRole().notNull().default('member'),
  status: membershipStatus().notNull().default('active'),
  blockedReason: text(),
  blockedAt: timestamp({ withTimezone: true }),
  joinedAt: createdAt(),
}, t => [
  primaryKey({ columns: [t.userId, t.libraryId] }),
  index('memberships_library_idx').on(t.libraryId, t.role),
  check('memberships_blocked_consistent', sql`(${t.status} = 'blocked') = (${t.blockedAt} is not null)`),
])

export const membershipRequests = pgTable('membership_requests', {
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  libraryId: integer().notNull().references(() => libraries.id, { onDelete: 'cascade' }),
  requestedAt: createdAt(),
}, t => [
  primaryKey({ columns: [t.userId, t.libraryId] }),
  index('membership_requests_library_idx').on(t.libraryId, t.requestedAt),
])

export const libraryRequests = pgTable('library_requests', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  description: text(),
  reason: text().notNull(),
  loanDays: integer().notNull().default(21),
  maxLoans: integer().notNull().default(3),
  maxRenewals: integer().notNull().default(2),
  holdDays: integer().notNull().default(3),
  status: libraryRequestStatus().notNull().default('pending'),
  decisionNote: text(),
  reviewedBy: integer().references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp({ withTimezone: true }),
  libraryId: integer().references(() => libraries.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, t => [
  index('library_requests_status_idx').on(t.status, t.createdAt),
  uniqueIndex('library_requests_one_pending_per_user').on(t.userId).where(sql`${t.status} = 'pending'`),
  check('library_requests_name_not_blank', sql`length(trim(${t.name})) > 0`),
  check('library_requests_reason_not_blank', sql`length(trim(${t.reason})) > 0`),
  check('library_requests_reviewed_consistent', sql`(${t.status} = 'pending') = (${t.reviewedAt} is null)`),
  check('library_requests_loan_days_positive', sql`${t.loanDays} > 0`),
  check('library_requests_max_loans_positive', sql`${t.maxLoans} > 0`),
  check('library_requests_max_renewals_non_negative', sql`${t.maxRenewals} >= 0`),
  check('library_requests_hold_days_positive', sql`${t.holdDays} > 0`),
])

export const books = pgTable('books', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  libraryId: integer().notNull().references(() => libraries.id, { onDelete: 'cascade' }),
  isbn: text(),
  title: text().notNull(),
  authors: text().notNull(),
  genre: text(),
  language: text(),
  publishedYear: integer(),
  description: text(),
  coverUrl: text(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, t => [
  unique('books_library_isbn_unique').on(t.libraryId, t.isbn),
  // Target of the composite foreign keys that keep copies/reservations in the book's library.
  unique('books_id_library_unique').on(t.id, t.libraryId),
  check('books_isbn_format', sql`${t.isbn} ~ '^([0-9]{9}[0-9X]|[0-9]{13})$'`),
  check('books_title_not_blank', sql`length(trim(${t.title})) > 0`),
  check('books_language_format', sql`${t.language} ~ '^[a-z]{2}$'`),
  check('books_published_year_range', sql`${t.publishedYear} between 0 and 3000`),
  index('books_search_idx').using('gin', sql`to_tsvector('simple', ${t.title} || ' ' || ${t.authors} || ' ' || coalesce(${t.genre}, '') || ' ' || coalesce(${t.description}, ''))`),
  // Substring / typo-tolerant search (`ILIKE '%…%'`, `similarity()`), needs pg_trgm.
  index('books_title_trgm_idx').using('gin', sql`lower(${t.title}) gin_trgm_ops`),
  index('books_authors_trgm_idx').using('gin', sql`lower(${t.authors}) gin_trgm_ops`),
  index('books_library_genre_idx').on(t.libraryId, t.genre),
])

/**
 * A physical copy on the shelf. `status` changes only through loans, returns and reservations.
 * A copy that appears in any loan or reservation cannot be deleted (foreign keys): set it to
 * `withdrawn` instead. Copies `on_loan` / `on_hold` can be neither deleted nor withdrawn (trigger).
 */
export const copies = pgTable('copies', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  bookId: integer().notNull(),
  /** Denormalised from the book so labels are unique per library and queries stay simple. */
  libraryId: integer().notNull(),
  label: text().notNull(),
  status: copyStatus().notNull().default('available'),
  note: text(),
  addedAt: createdAt(),
  updatedAt: updatedAt(),
}, t => [
  foreignKey({ name: 'copies_book_fk', columns: [t.bookId, t.libraryId], foreignColumns: [books.id, books.libraryId] }).onDelete('cascade'),
  unique('copies_library_label_unique').on(t.libraryId, t.label),
  unique('copies_id_library_unique').on(t.id, t.libraryId),
  index('copies_book_status_idx').on(t.bookId, t.status),
  check('copies_label_not_blank', sql`length(trim(${t.label})) > 0`),
])

export const loans = pgTable('loans', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  libraryId: integer().notNull().references(() => libraries.id, { onDelete: 'cascade' }),
  copyId: integer().notNull(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'restrict' }),
  /** The curator who checked the copy out (NULL if their account was deleted). */
  checkedOutBy: integer().references(() => users.id, { onDelete: 'set null' }),
  checkedOutAt: createdAt(),
  dueAt: timestamp({ withTimezone: true }).notNull(),
  returnedAt: timestamp({ withTimezone: true }),
  returnedTo: integer().references(() => users.id, { onDelete: 'set null' }),
  renewCount: integer().notNull().default(0),
}, t => [
  foreignKey({ name: 'loans_copy_fk', columns: [t.copyId, t.libraryId], foreignColumns: [copies.id, copies.libraryId] }),
  uniqueIndex('loans_one_active_per_copy').on(t.copyId).where(sql`${t.returnedAt} is null`),
  index('loans_user_active_idx').on(t.userId, t.libraryId).where(sql`${t.returnedAt} is null`),
  index('loans_library_due_idx').on(t.libraryId, t.dueAt).where(sql`${t.returnedAt} is null`),
  index('loans_copy_idx').on(t.copyId, t.checkedOutAt),
  check('loans_due_after_checkout', sql`${t.dueAt} > ${t.checkedOutAt}`),
  check('loans_returned_after_checkout', sql`${t.returnedAt} >= ${t.checkedOutAt}`),
  check('loans_renew_count_non_negative', sql`${t.renewCount} >= 0`),
])

export const reservations = pgTable('reservations', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  libraryId: integer().notNull(),
  bookId: integer().notNull(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  copyId: integer(),
  status: reservationStatus().notNull().default('waiting'),
  createdAt: createdAt(),
  readyAt: timestamp({ withTimezone: true }),
  readyUntil: timestamp({ withTimezone: true }),
  closedAt: timestamp({ withTimezone: true }),
}, t => [
  foreignKey({ name: 'reservations_book_fk', columns: [t.bookId, t.libraryId], foreignColumns: [books.id, books.libraryId] }).onDelete('cascade'),
  foreignKey({ name: 'reservations_copy_fk', columns: [t.copyId, t.libraryId], foreignColumns: [copies.id, copies.libraryId] }),
  uniqueIndex('reservations_one_open_per_member').on(t.bookId, t.userId).where(sql`${t.status} in ('waiting', 'ready')`),
  uniqueIndex('reservations_one_ready_per_copy').on(t.copyId).where(sql`${t.status} = 'ready'`),
  index('reservations_queue_idx').on(t.bookId, t.createdAt).where(sql`${t.status} = 'waiting'`),
  index('reservations_ready_until_idx').on(t.readyUntil).where(sql`${t.status} = 'ready'`),
  index('reservations_user_idx').on(t.userId, t.status),
  check('reservations_ready_has_copy', sql`${t.status} <> 'ready' or (${t.copyId} is not null and ${t.readyAt} is not null and ${t.readyUntil} is not null)`),
  check('reservations_waiting_has_no_copy', sql`${t.status} <> 'waiting' or ${t.copyId} is null`),
  check('reservations_closed_consistent', sql`(${t.status} in ('waiting', 'ready')) = (${t.closedAt} is null)`),
])

export const notifications = pgTable('notifications', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  libraryId: integer().notNull().references(() => libraries.id, { onDelete: 'cascade' }),
  kind: notificationKind().notNull(),
  loanId: integer().references(() => loans.id, { onDelete: 'cascade' }),
  reservationId: integer().references(() => reservations.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
  readAt: timestamp({ withTimezone: true }),
}, t => [
  index('notifications_user_unread_idx').on(t.userId, t.createdAt).where(sql`${t.readAt} is null`),
  uniqueIndex('notifications_once_per_loan').on(t.kind, t.loanId).where(sql`${t.loanId} is not null`),
  uniqueIndex('notifications_once_per_reservation').on(t.kind, t.reservationId).where(sql`${t.reservationId} is not null`),
])

export const pushSubscriptions = pgTable('push_subscriptions', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  endpoint: text().notNull().unique(),
  p256dh: text().notNull(),
  auth: text().notNull(),
  createdAt: createdAt(),
}, t => [
  index('push_subscriptions_user_idx').on(t.userId),
])

/**
 * Every step of an agent conversation: what the user said, what the model answered,
 * each tool call with its arguments and result, and plans waiting for confirmation.
 * A write tool may only run after its `plan` step is `confirmed` by the same user.
 */
export const agentSteps = pgTable('agent_steps', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  conversationId: uuid().notNull(),
  userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
  libraryId: integer().references(() => libraries.id, { onDelete: 'set null' }),
  step: integer().notNull(),
  kind: agentStepKind().notNull(),
  status: agentStepStatus().notNull().default('ok'),
  toolName: text(),
  content: jsonb().notNull(),
  createdAt: createdAt(),
}, t => [
  unique('agent_steps_conversation_step_unique').on(t.conversationId, t.step),
  index('agent_steps_user_idx').on(t.userId, t.createdAt),
  check('agent_steps_step_positive', sql`${t.step} > 0`),
  check('agent_steps_tool_name', sql`(${t.kind} = 'tool_call') = (${t.toolName} is not null)`),
  check('agent_steps_confirmation_only_for_plans', sql`${t.kind} = 'plan' or ${t.status} in ('ok', 'failed')`),
])

export type UserRow = typeof users.$inferSelect
export type LibraryRow = typeof libraries.$inferSelect
export type MembershipRow = typeof memberships.$inferSelect
export type MembershipRequestRow = typeof membershipRequests.$inferSelect
export type LibraryRequestRow = typeof libraryRequests.$inferSelect
export type BookRow = typeof books.$inferSelect
export type CopyRow = typeof copies.$inferSelect
export type LoanRow = typeof loans.$inferSelect
export type ReservationRow = typeof reservations.$inferSelect
export type NotificationRow = typeof notifications.$inferSelect
export type AgentStepRow = typeof agentSteps.$inferSelect

export type CopyStatus = (typeof copyStatus.enumValues)[number]
export type MembershipStatus = (typeof membershipStatus.enumValues)[number]
export type LibraryRequestStatus = (typeof libraryRequestStatus.enumValues)[number]
export type ReservationStatus = (typeof reservationStatus.enumValues)[number]
