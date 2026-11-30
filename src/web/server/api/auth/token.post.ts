import { z } from 'zod'
import { verifyCredentials } from '../../services/auth'

const body = z.object({
  email: z.string().trim().toLowerCase().min(1),
  password: z.string().min(1),
})

/** Bearer access token for the mobile app and the agent. */
export default defineEventHandler(async (event) => {
  const user = await verifyCredentials(await readValid(event, body))
  const { jwt } = useRuntimeConfig()
  return { accessToken: await signAccessToken(user), tokenType: 'Bearer', expiresIn: jwt.expiresIn, user }
})
