import { z } from 'zod'
import { verifyCredentials } from '../../services/auth'

const body = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Vpiši e-naslov.'),
  password: z.string().min(1, 'Vpiši geslo.'),
})

/** Checks e-mail and password and starts a web session. */
export default defineEventHandler(async (event) => {
  const user = await verifyCredentials(await readValid(event, body))
  await setUserSession(event, { user, loggedInAt: Date.now() })
  return user
})
