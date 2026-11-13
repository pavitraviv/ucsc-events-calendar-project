import { auth } from '@/lib/auth'
import { toNextJsHandler } from 'better-auth/next-js'
import { safeFlyerUrl } from '@/lib/flyers'

export const { GET, POST } = toNextJsHandler(auth)