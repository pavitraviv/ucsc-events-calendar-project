import { betterAuth } from 'better-auth'
import { Pool } from 'pg'
import { resolveRole } from '@/lib/resolve-role'

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.DATABASE_URL }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      hd: 'ucsc.edu',
      prompt: 'select_account',
    },
  },
  user: {
    additionalFields: {
      // input: false means the browser can no longer set this field itself
      role: { type: 'string', required: false, input: false, defaultValue: 'attendee' },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!user.email.endsWith('@ucsc.edu')) return false
          // poster if the email is an admin or a scraped org contact, otherwise attendee
          const role = await resolveRole(user.email.toLowerCase())
          return { data: { ...user, role } }
        },
      },
      update: {
        before: async (data) => {
          // roles are only changed by the server (admin approval), never through a profile update
          if ((data as { role?: string }).role !== undefined) return false
          return { data }
        },
      },
    },
  },
})