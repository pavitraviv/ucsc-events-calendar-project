// import { betterAuth } from 'better-auth'
// import Database from 'better-sqlite3'

// export const auth = betterAuth({
//   database: new Database('./sqlite.db'),
//   socialProviders: {
//     google: {
//       clientId: process.env.GOOGLE_CLIENT_ID as string,
//       clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
//       hd: 'ucsc.edu',
//       prompt: 'select_account',
//     },
//   },
//   databaseHooks: {
//     user: {
//       create: {
//         before: async (user) => {
//           if (!user.email.endsWith('@ucsc.edu')) return false
//           return { data: user }
//         },
//       },
//     },
//   },
// })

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
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!user.email.endsWith('@ucsc.edu')) return false
          return { data: user }
        },
      },
    },
  },
})