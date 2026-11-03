import { betterAuth } from 'better-auth'
import { Pool } from 'pg'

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
      role: { type: 'string', required: false, input: true },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!user.email.endsWith('@ucsc.edu')) return false
          return { data: user }
        },
      },
      update: {
        before: async (data) => {
          const role = (data as { role?: string }).role
          // only allow the two valid roles
          if (role !== undefined && !['attendee', 'poster'].includes(role)) {
            return false
          }
          return { data }
        },
      },
    },
  },
})