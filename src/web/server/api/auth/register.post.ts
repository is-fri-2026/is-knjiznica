import { z } from 'zod'
import { users } from '../../db/schema'

const body = z.object({
  name: z.string().trim().min(1, 'Vpiši ime.').max(80),
  email: z.email('Vpiši veljaven e-naslov.').transform(e => e.trim().toLowerCase()),
  password: z.string().min(8, 'Geslo mora imeti vsaj 8 znakov.').max(200),
})

/** Creates an account and signs it in (web session cookie). */
export default defineEventHandler(async (event) => {
  const input = await readValid(event, body)
  const [user] = await useDb().insert(users)
    .values({ name: input.name, email: input.email, passwordHash: await hashPassword(input.password) })
    .returning({ id: users.id, email: users.email, name: users.name })
    .catch(rethrowDbError)
  await setUserSession(event, { user: user!, loggedInAt: Date.now() })
  setResponseStatus(event, 201)
  return user!
})
