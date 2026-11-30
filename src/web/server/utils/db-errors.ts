/**
 * Turns a PostgreSQL constraint/trigger violation into 409 Problem Details, so a
 * race the service layer did not catch (two curators checking out the same copy)
 * still gets a clear answer instead of a 500. Other errors are rethrown as is.
 *
 *   await useDb().transaction(tx => ...).catch(rethrowDbError)
 */
export function rethrowDbError(error: unknown): never {
  const pg = findPgError(error)
  if (pg) {
    const detail = constraintMessages[pg.constraint ?? ''] ?? pgCodeMessages[pg.code]
    if (detail) throw conflict(detail, `urn:shelfie:problem:${pg.constraint ?? pg.code}`)
  }
  throw error
}

interface PgError { code: string, constraint?: string }

function findPgError(error: unknown): PgError | undefined {
  // Drizzle wraps the driver error in `cause`.
  for (let e = error as { code?: unknown, cause?: unknown } | undefined, depth = 0; e && depth < 5; e = e.cause as typeof e, depth++) {
    if (typeof e.code === 'string' && /^\d{2}[0-9A-Z]{3}$/.test(e.code)) return e as PgError
  }
  return undefined
}

const pgCodeMessages: Record<string, string> = {
  23505: 'Zapis s temi podatki že obstaja.',
  23503: 'Na ta zapis se še sklicujejo drugi zapisi.',
  23514: 'Sprememba krši pravilo knjižnice.',
}

/** Constraint / trigger names from server/db/schema.ts and the rules migration. */
const constraintMessages: Record<string, string> = {
  library_has_admin: 'Knjižnica mora imeti vsaj enega aktivnega administratorja.',
  copy_in_circulation: 'Izvod je izposojen ali na prevzemu.',
  loan_borrower_active_member: 'Izposojevalec ni aktiven član te knjižnice.',
  loan_copy_available: 'Izvod za tega člana ni na voljo.',
  reservation_member_active: 'Rezervirajo lahko samo aktivni člani.',
  users_email_key: 'Račun s tem e-naslovom že obstaja.',
  libraries_slug_key: 'Knjižnica s tem spletnim imenom že obstaja.',
  memberships_pkey: 'Uporabnik je že član te knjižnice.',
  books_library_isbn_unique: 'Knjiga s tem ISBN je že v katalogu.',
  copies_library_label_unique: 'Izvod s to oznako v tej knjižnici že obstaja.',
  loans_one_active_per_copy: 'Izvod je že izposojen.',
  reservations_one_open_per_member: 'Za to knjigo si že v čakalni vrsti.',
  reservations_one_ready_per_copy: 'Izvod je že pridržan za drugo rezervacijo.',
  loans_copy_fk: 'Izvod ima zgodovino izposoj; namesto brisanja ga umakni.',
  reservations_copy_fk: 'Izvod ima zgodovino rezervacij; namesto brisanja ga umakni.',
  loans_user_id_users_id_fkey: 'Uporabnik ima zgodovino izposoj in ga ni mogoče izbrisati.',
}
