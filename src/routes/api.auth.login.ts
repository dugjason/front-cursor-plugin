import { createFileRoute } from '@tanstack/react-router'
import * as z from 'zod'

import { encrypt } from '@/utils/crypto'
import { createSessionCookie } from '@/utils/cookie'
import { validationErrorResponse } from '@/utils/http'

const requestSchema = z.object({
  token: z.string().min(1, 'API token is required'),
})

export const Route = createFileRoute('/api/auth/login')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json()
        const parsed = requestSchema.safeParse(body)
        if (!parsed.success) {
          return validationErrorResponse(z.treeifyError(parsed.error))
        }

        const { payload } = encrypt(parsed.data.token)
        const cookie = createSessionCookie(payload)

        return new Response(null, { status: 204, headers: { 'Set-Cookie': cookie } })
      },
    },
  }
})

