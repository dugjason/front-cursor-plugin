import { createFileRoute } from '@tanstack/react-router'

import { readSessionCookie } from '@/utils/cookie'
import { decrypt } from '@/utils/crypto'

export const Route = createFileRoute('/api/auth/session')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const encryptedSession = readSessionCookie(request.headers.get('cookie'))
        if (!encryptedSession) {
          return Response.json({ authenticated: false })
        }

        try {
          decrypt(encryptedSession)
          return Response.json({ authenticated: true })
        } catch {
          return Response.json({ authenticated: false })
        }
      },
    },
  }
})

