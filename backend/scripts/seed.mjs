import 'dotenv/config'
import bcrypt from 'bcrypt'
import pg from 'pg'

const {
  DATABASE_URL,
  SEED_SUPER_ADMIN_EMAIL,
  SEED_SUPER_ADMIN_PASSWORD,
  SEED_DEMO_PASSWORD,
} = process.env

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (!DATABASE_URL) fail('DATABASE_URL is missing in backend/.env')
if (!SEED_SUPER_ADMIN_EMAIL || !SEED_SUPER_ADMIN_PASSWORD || !SEED_DEMO_PASSWORD) {
  fail(
    'Set SEED_SUPER_ADMIN_EMAIL, SEED_SUPER_ADMIN_PASSWORD and SEED_DEMO_PASSWORD in backend/.env',
  )
}
if (SEED_SUPER_ADMIN_PASSWORD.length < 8 || SEED_DEMO_PASSWORD.length < 8) {
  fail('Seed passwords must be at least 8 characters long')
}

const useSsl = /sslmode=require/.test(DATABASE_URL) || process.env.DB_SSL === 'true'
const client = new pg.Client({
  connectionString: DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
})

const accounts = [
  {
    name: 'Super Admin',
    email: SEED_SUPER_ADMIN_EMAIL.toLowerCase(),
    password: SEED_SUPER_ADMIN_PASSWORD,
    role: 'SUPER_ADMIN',
    roleName: 'Super Admin',
  },
  {
    name: 'Demo Admin',
    email: 'admin@taskflow.demo',
    password: SEED_DEMO_PASSWORD,
    role: 'ADMIN',
    roleName: 'Admin',
  },
  {
    name: 'Demo User',
    email: 'user@taskflow.demo',
    password: SEED_DEMO_PASSWORD,
    role: 'USER',
    roleName: 'User',
  },
]

try {
  await client.connect()

  for (const account of accounts) {
    const found = await client.query('SELECT id FROM roles WHERE name = $1', [
      account.roleName,
    ])
    if (found.rowCount === 0) {
      fail(
        `The role "${account.roleName}" does not exist yet. Start the backend once so it creates the tables and roles, then run the seed again.`,
      )
    }
    const roleId = found.rows[0].id

    const hash = await bcrypt.hash(account.password, 10)
    const result = await client.query(
      `INSERT INTO users (name, email, "passwordHash", role, "roleId")
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      [account.name, account.email, hash, account.role, roleId],
    )

    if (result.rowCount === 0) {
      // Already there: only fill in a missing role link, change nothing else
      await client.query(
        'UPDATE users SET "roleId" = $1 WHERE email = $2 AND "roleId" IS NULL',
        [roleId, account.email],
      )
    }

    console.log(
      `${account.role.padEnd(12)} ${account.email.padEnd(30)} ${
        result.rowCount === 1 ? 'created' : 'already exists (left unchanged)'
      }`,
    )
  }
} catch (err) {
  if (err.code === '42P01') {
    fail(
      'The tables do not exist yet. Start the backend once so it creates them, then run the seed again.',
    )
  }
  fail(`Seed failed: ${err.message}`)
} finally {
  await client.end()
}
