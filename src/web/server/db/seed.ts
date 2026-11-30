/**
 * Fills an empty database with demo data: `bun run db:seed` (after `bun run db:migrate`).
 * `bun run db:seed --reset` first empties every table. Never run it against production.
 */
import { existsSync } from 'node:fs'
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/node-postgres'
import { relations } from './relations'
import { users } from './schema'
import { DEMO_PASSWORD, seedDemoData } from './seed-data'

if (existsSync('.env')) process.loadEnvFile('.env')
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set')
if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed with NODE_ENV=production')

// Same sslmode handling as server/utils/db.ts.
const db = drizzle({ connection: { connectionString: url.replace(/([?&]sslmode=)require\b/, '$1verify-full') }, relations })

try {
  if (process.argv.includes('--reset')) {
    await db.execute(sql`TRUNCATE users, libraries, memberships, books, copies, loans, reservations, notifications, push_subscriptions, agent_steps RESTART IDENTITY CASCADE`)
    console.log('Emptied all tables.')
  }
  else if ((await db.$count(users)) > 0) {
    console.log('The database already has users; run with --reset to replace them with demo data.')
    process.exit(1)
  }

  // Same hasher and defaults as nuxt-auth-utils' hashPassword, so the demo users can log in.
  const passwordHash = await new Hash(new Scrypt({})).make(DEMO_PASSWORD)
  const seeded = await seedDemoData(db, passwordHash)

  console.log(`Seeded ${Object.keys(seeded.users).length} users and ${Object.keys(seeded.libraries).length} libraries. Password for every user: ${DEMO_PASSWORD}`)
  for (const u of Object.values(seeded.users)) console.log(`  ${u.email}`)
}
finally {
  await db.$client.end()
}
