import type { User } from '#auth-utils'
import { jwtVerify, SignJWT } from 'jose'

function jwtConfig() {
  const { jwt } = useRuntimeConfig()
  if (!jwt.secret || jwt.secret.length < 32) throw new Error('NUXT_JWT_SECRET must be at least 32 characters')
  return { ...jwt, key: new TextEncoder().encode(jwt.secret) }
}

/** Issues a bearer access token for the mobile app and the agent. */
export async function signAccessToken(user: User) {
  const { key, issuer, audience, expiresIn } = jwtConfig()
  return new SignJWT({ email: user.email, name: user.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key)
}

/** Checks signature, exp, iss and aud. Returns null for any invalid token. */
export async function verifyAccessToken(token: string): Promise<User | null> {
  const { key, issuer, audience } = jwtConfig()
  try {
    const { payload } = await jwtVerify(token, key, { issuer, audience, algorithms: ['HS256'] })
    const id = Number(payload.sub)
    if (!Number.isInteger(id) || typeof payload.email !== 'string' || typeof payload.name !== 'string') return null
    return { id, email: payload.email, name: payload.name }
  }
  catch {
    return null
  }
}
