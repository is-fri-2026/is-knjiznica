import { eq } from 'drizzle-orm'
import { users } from '../db/schema'

/** Checks e-mail and password. Same answer for an unknown e-mail and a wrong password. */
export async function verifyCredentials(input: { email: string, password: string }) {
  const [row] = await useDb().select().from(users).where(eq(users.email, input.email)).limit(1)
  const ok = row ? await verifyPassword(row.passwordHash, input.password) : false
  if (!row || !ok) throw unauthorized('E-naslov ali geslo ni pravilno.')
  return { id: row.id, email: row.email, name: row.name }
}
